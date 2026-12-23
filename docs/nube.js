// Sesión y datos en Supabase. Los permisos se comprueban en la base de datos, no aquí.
window.Nube = (() => {
  const { url, clave } = window.KIT_NUBE;
  const LLAVE = 'kit-sesion';
  let sesion = null;

  class ErrorNube extends Error {
    constructor(estado, codigo) {
      super('No se ha podido completar la operación.');
      this.estado = estado;
      this.codigo = codigo;
    }
  }

  const guardado = {
    leer() { try { return sessionStorage.getItem(LLAVE) || localStorage.getItem(LLAVE); } catch { return null; } },
    poner(v) {
      try {
        const sitio = sessionStorage.getItem(LLAVE) ? sessionStorage : localStorage;
        v ? sitio.setItem(LLAVE, v) : sitio.removeItem(LLAVE);
      } catch {}
    },
    // La sesión del administrador termina al cerrar la pestaña
    soloPestana() {
      try {
        const v = localStorage.getItem(LLAVE);
        if (!v) return;
        sessionStorage.setItem(LLAVE, v);
        localStorage.removeItem(LLAVE);
      } catch {}
    }
  };

  function leerToken(token) {
    const parte = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(parte));
  }

  function abrir(r) {
    const datos = leerToken(r.access_token);
    sesion = { token: r.access_token, caduca: datos.exp * 1000, id: datos.sub, nivel: datos.aal };
    guardado.poner(r.refresh_token);
  }

  function cerrar() {
    sesion = null;
    guardado.poner(null);
  }

  async function llamar(ruta, { metodo = 'GET', cuerpo, cabeceras = {}, token } = {}) {
    let r;
    try {
      r = await fetch(url + ruta, {
        method: metodo,
        headers: {
          apikey: clave,
          ...(token ? { Authorization: 'Bearer ' + token } : {}),
          ...(cuerpo === undefined ? {} : { 'Content-Type': 'application/json' }),
          ...cabeceras
        },
        body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
        credentials: 'omit',
        signal: AbortSignal.timeout(15000)
      });
    } catch {
      throw new ErrorNube(0, 'sin_conexion');
    }
    const texto = await r.text();
    let datos = null;
    try { datos = texto ? JSON.parse(texto) : null; } catch {}
    if (!r.ok) throw new ErrorNube(r.status, datos && (datos.error_code || datos.code));
    return datos;
  }

  const enFila = tarea => navigator.locks ? navigator.locks.request(LLAVE, tarea) : tarea();

  async function renovar() {
    await enFila(async () => {
      if (sesion && sesion.caduca - Date.now() > 60000) return;
      const refresco = guardado.leer();
      if (!refresco) { cerrar(); throw new ErrorNube(401, 'sin_sesion'); }
      try {
        abrir(await llamar('/auth/v1/token?grant_type=refresh_token', { metodo: 'POST', cuerpo: { refresh_token: refresco } }));
      } catch (e) {
        if (e.estado >= 400 && e.estado < 500 && e.estado !== 429) cerrar();
        throw e;
      }
    });
  }

  async function privada(ruta, opciones) {
    if (!sesion || sesion.caduca - Date.now() < 60000) await renovar();
    return llamar(ruta, { ...opciones, token: sesion.token });
  }

  const tabla = (nombre, filtros = {}) => `/rest/v1/${nombre}?${new URLSearchParams(filtros)}`;

  async function todas(nombre, filtros) {
    const filas = [];
    for (let desde = 0; ; desde += 1000) {
      const parte = await privada(tabla(nombre, { ...filtros, limit: 1000, offset: desde }));
      filas.push(...parte);
      if (parte.length < 1000) return filas;
    }
  }

  return {
    activa: Boolean(url && clave),
    get sesion() { return sesion; },
    haySesionGuardada: () => Boolean(guardado.leer()),
    soloPestana: guardado.soloPestana,

    renovar,
    async entrar(correo, contrasena) {
      abrir(await llamar('/auth/v1/token?grant_type=password', { metodo: 'POST', cuerpo: { email: correo, password: contrasena } }));
    },
    async registrar({ correo, contrasena, nombre, codigo }) {
      const r = await llamar('/auth/v1/signup', { metodo: 'POST', cuerpo: { email: correo, password: contrasena, data: { nombre, codigo } } });
      if (!r.access_token) throw new ErrorNube(400, 'falta_confirmar');
      abrir(r);
    },
    async salir() {
      const token = sesion && sesion.token;
      cerrar();
      if (token) await llamar('/auth/v1/logout?scope=local', { metodo: 'POST', token }).catch(() => {});
    },
    cambiarContrasena: password => privada('/auth/v1/user', { metodo: 'PUT', cuerpo: { password } }),

    async factores() { return (await privada('/auth/v1/user')).factors || []; },
    async crearFactor() {
      for (const f of await this.factores()) {
        if (f.status === 'unverified') await privada('/auth/v1/factors/' + f.id, { metodo: 'DELETE' });
      }
      return privada('/auth/v1/factors', { metodo: 'POST', cuerpo: { factor_type: 'totp', friendly_name: 'Tu kit ESP32-S3', issuer: 'Tu kit ESP32-S3' } });
    },
    async verificarFactor(id, code) {
      const reto = await privada(`/auth/v1/factors/${id}/challenge`, { metodo: 'POST', cuerpo: {} });
      abrir(await privada(`/auth/v1/factors/${id}/verify`, { metodo: 'POST', cuerpo: { challenge_id: reto.id, code } }));
    },

    perfiles: () => todas('perfiles', { select: 'id,nombre,rol,creado', order: 'nombre' }),
    progreso: usuario => todas('progreso', { select: 'usuario,paso,hecho', order: 'usuario,paso', ...(usuario ? { usuario: 'eq.' + usuario } : {}) }),
    marcar: pasos => privada(tabla('progreso', { on_conflict: 'usuario,paso' }), {
      metodo: 'POST', cuerpo: pasos.map(paso => ({ paso })), cabeceras: { Prefer: 'resolution=ignore-duplicates,return=minimal' }
    }),
    desmarcar: paso => privada(tabla('progreso', { paso: 'eq.' + paso, usuario: 'eq.' + sesion.id }), { metodo: 'DELETE' }),

    mensajes: (conversacion, canal) => privada(tabla('mensajes', {
      select: 'id,autor,texto,creado', conversacion: 'eq.' + conversacion, canal: 'eq.' + canal, order: 'id.desc', limit: 100
    })),
    escribir: (conversacion, canal, texto) => privada('/rest/v1/mensajes', {
      metodo: 'POST', cuerpo: { conversacion, canal, texto }, cabeceras: { Prefer: 'return=minimal' }
    }),
    borrarMensaje: id => privada(tabla('mensajes', { id: 'eq.' + id }), { metodo: 'DELETE' }),
    leido: (conversacion, canal, ultimo) => privada(tabla('lecturas', { on_conflict: 'usuario,conversacion,canal' }), {
      metodo: 'POST', cuerpo: { conversacion, canal, ultimo }, cabeceras: { Prefer: 'resolution=merge-duplicates,return=minimal' }
    }),
    sinLeer: () => privada('/rest/v1/rpc/sin_leer', { metodo: 'POST', cuerpo: {} }),

    crearInvitacion: () => privada('/rest/v1/rpc/crear_invitacion', { metodo: 'POST', cuerpo: {} }),
    async copia() {
      const [perfiles, progreso, mensajes] = await Promise.all([
        this.perfiles(), this.progreso(), todas('mensajes', { select: '*', order: 'id' })
      ]);
      return { fecha: new Date().toISOString(), perfiles, progreso, mensajes };
    }
  };
})();
