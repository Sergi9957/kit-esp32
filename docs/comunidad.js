// Cuenta, progreso en la nube, mensajes y panel del administrador
{
  const $ = s => document.querySelector(s);
  const CANALES = { general: 'General', dudas: 'Dudas', progreso: 'Progreso' };
  const PENDIENTE = 'kit-pendiente';

  let yo = null;           // mi perfil
  let gente = [];          // perfiles que puedo ver
  let avances = new Map(); // progreso por usuario
  let alumno = null;       // conversación abierta
  let canal = 'general';
  let avisos = [];
  let ultimaLista = '';
  let turno = 0;
  let relojChat, relojAvisos;

  const soyAdmin = () => yo && yo.rol === 'admin';
  const verificado = () => Nube.sesion && Nube.sesion.nivel === 'aal2';

  // Crea elementos con texto plano: nada de lo que escriben los usuarios se interpreta como HTML
  function el(tipo, atributos = {}, ...hijos) {
    const e = document.createElement(tipo);
    for (const [k, v] of Object.entries(atributos)) {
      if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else if (k === 'class') e.className = v;
      else if (v === true) e.setAttribute(k, '');
      else if (v !== false && v != null) e.setAttribute(k, v);
    }
    e.append(...hijos.filter(h => h != null && h !== false));
    return e;
  }

  function mensajeError(e, contexto) {
    if (e.estado === 0) return 'No hay conexión. Inténtalo de nuevo en un momento.';
    if (e.estado === 429) return 'Demasiados intentos. Espera unos minutos.';
    if (e.codigo === 'weak_password') return 'Elige una contraseña más larga o menos común.';
    if (e.codigo === 'same_password') return 'La contraseña nueva tiene que ser distinta de la actual.';
    if (contexto === 'entrar') return 'El correo o la contraseña no son correctos.';
    if (contexto === 'registro') return 'No se ha podido crear la cuenta. Revisa el código de invitación y prueba con otro nombre de usuario.';
    if (contexto === 'codigo') return 'El código no es correcto o ha caducado.';
    if (contexto === 'mensaje') return 'No se ha podido enviar. Si has escrito muchos seguidos, espera un minuto.';
    return 'No se ha podido completar. Inténtalo de nuevo.';
  }

  // Progreso

  const pendiente = {
    leer() { try { return JSON.parse(localStorage.getItem(PENDIENTE)) || {}; } catch { return {}; } },
    poner(p) { try { localStorage.setItem(PENDIENTE, JSON.stringify(p)); } catch {} }
  };

  // De quién son los pasos guardados en este navegador
  function duenoLocal(id) {
    try {
      if (id === undefined) return localStorage.getItem('kit-dueno');
      id ? localStorage.setItem('kit-dueno', id) : localStorage.removeItem('kit-dueno');
    } catch {}
    return null;
  }

  let enviando = Promise.resolve();
  function enviarPendiente() {
    enviando = enviando.catch(() => {}).then(async () => {
      if (!yo) return;
      const p = pendiente.leer();
      const altas = Object.keys(p).filter(k => p[k]);
      if (altas.length) await Nube.marcar(altas);
      for (const paso of Object.keys(p).filter(k => !p[k])) await Nube.desmarcar(paso);
      const ahora = pendiente.leer();
      for (const k of Object.keys(p)) if (ahora[k] === p[k]) delete ahora[k];
      pendiente.poner(ahora);
    });
    return enviando;
  }

  window.addEventListener('paso', async e => {
    if (!yo && !Nube.haySesionGuardada()) return;
    pendiente.poner({ ...pendiente.leer(), [e.detail.id]: e.detail.hecho ? 1 : 0 });
    try {
      await enviarPendiente();
      avisar('');
    } catch {
      avisar('Tu progreso está guardado en este navegador. Se subirá cuando vuelva la conexión.');
    }
  });
  window.addEventListener('online', () => enviarPendiente().then(() => avisar(''), () => {}));

  function avisar(texto) {
    $('#aviso').textContent = texto;
    $('#aviso').hidden = !texto;
  }

  // Sesión

  async function iniciar({ sumarLocal } = {}) {
    gente = await Nube.perfiles();
    yo = gente.find(p => p.id === Nube.sesion.id);
    if (!yo) throw new Error('Falta el perfil');
    if (soyAdmin()) Nube.soloPestana();
    const antes = duenoLocal();
    if (antes && antes !== yo.id) {
      pendiente.poner({});
    } else if (sumarLocal) {
      const p = pendiente.leer();
      for (const k of Object.keys(Progreso.hechos)) if (!(k in p)) p[k] = 1;
      pendiente.poner(p);
    }
    duenoLocal(yo.id);
    await enviarPendiente().catch(() => {});
    const hechos = {};
    for (const f of await Nube.progreso(yo.id)) hechos[f.paso] = 1;
    for (const [k, v] of Object.entries(pendiente.leer())) v ? hechos[k] = 1 : delete hechos[k];
    Progreso.poner(hechos);
    alumno = soyAdmin() ? null : yo.id;
    clearInterval(relojAvisos);
    relojAvisos = setInterval(() => { if (!document.hidden) mirarAvisos(); }, 30000);
    mirarAvisos();
  }

  async function salir() {
    await enviarPendiente().catch(() => {});
    clearInterval(relojAvisos);
    clearInterval(relojChat);
    turno++;
    yo = null; gente = []; avisos = []; alumno = null; canal = 'general'; avances = new Map();
    pendiente.poner({});
    Progreso.poner({});
    duenoLocal('');
    await Nube.salir();
    pintarMenu();
    location.hash = 'cuenta';
    pintarCuenta();
  }

  window.addEventListener('storage', e => {
    if (e.key === 'kit-sesion' && Boolean(e.newValue) !== Boolean(yo)) location.reload();
  });

  function pintarMenu() {
    const n = avisos.reduce((s, a) => s + Number(a.cuantos), 0);
    $('#m-chat').hidden = !yo;
    $('#m-chat').replaceChildren('Mensajes', n ? el('span', { class: 'globo', 'aria-label': n + ' sin leer' }, String(n)) : '');
    $('#m-cuenta').textContent = yo ? yo.nombre : 'Entrar';
  }

  async function mirarAvisos() {
    if (!yo) return;
    try { avisos = await Nube.sinLeer(); } catch { return; }
    pintarMenu();
    if (vistaActual() === 'chat') pintarListas();
  }

  // Formularios

  function campo(id, etiqueta, atributos, ayuda) {
    return el('div', { class: 'campo' },
      el('label', { for: id }, etiqueta),
      el('input', { id, name: id, required: true, ...atributos, 'aria-describedby': ayuda ? id + '-a' : null }),
      ayuda && el('p', { class: 'mut ayuda', id: id + '-a' }, ayuda));
  }

  function formulario({ titulo, intro, campos, boton, contexto, enviar, pie }) {
    const estado = el('p', { class: 'estado', role: 'alert' });
    const enviarBoton = el('button', { class: 'b p', type: 'submit' }, boton);
    const trampa = el('div', { class: 'trampa', 'aria-hidden': 'true' },
      el('label', {}, 'Web', el('input', { name: 'web', tabindex: '-1', autocomplete: 'off' })));
    const f = el('form', { class: 'ped tarjeta' },
      el('h2', {}, titulo), intro && el('p', { class: 'mut' }, intro), ...campos, trampa,
      el('div', { class: 'row' }, enviarBoton), estado, pie);
    f.addEventListener('submit', async e => {
      e.preventDefault();
      const v = Object.fromEntries(new FormData(f));
      if (v.web) return;
      enviarBoton.disabled = true;
      estado.textContent = '';
      try {
        await enviar(v, estado, f);
      } catch (x) {
        estado.textContent = x.aviso || mensajeError(x, contexto);
      } finally {
        enviarBoton.disabled = false;
      }
    });
    return f;
  }

  const claveNueva = (id, etiqueta = 'Contraseña') => campo(id, etiqueta, { type: 'password', autocomplete: 'new-password', minlength: 12, maxlength: 72 },
    'Al menos 12 caracteres. Una frase corta que recuerdes funciona bien.');

  const enlaceBoton = (texto, onclick) => el('button', { type: 'button', class: 'enlace', onclick }, texto);

  function verEntrar() {
    $('#cuenta').replaceChildren(formulario({
      titulo: 'Entra en tu cuenta',
      campos: [
        campo('correo', 'Correo', { type: 'email', autocomplete: 'username', maxlength: 200 }),
        campo('contrasena', 'Contraseña', { type: 'password', autocomplete: 'current-password', maxlength: 72 })
      ],
      boton: 'Entrar',
      contexto: 'entrar',
      async enviar(v) {
        await Nube.entrar(v.correo.trim(), v.contrasena);
        await iniciar({ sumarLocal: true });
        pintarCuenta();
        pintarMenu();
      },
      pie: el('p', { class: 'mut' }, '¿Tienes un código de invitación? ', enlaceBoton('Crea tu cuenta', verRegistro))
    }));
  }

  function verRegistro() {
    $('#cuenta').replaceChildren(formulario({
      titulo: 'Crea tu cuenta',
      intro: 'Necesitas un código de invitación. Los pasos que ya tengas marcados se añadirán a tu cuenta.',
      campos: [
        campo('codigo', 'Código de invitación', { autocomplete: 'off', maxlength: 40, placeholder: 'XXXX-XXXX-XXXX-XXXX' }),
        campo('nombre', 'Nombre de usuario', { autocomplete: 'nickname', minlength: 3, maxlength: 20, pattern: '[A-Za-z0-9_.\\-]{3,20}', title: 'De 3 a 20 letras sin tilde, números, punto o guion' },
          'De 3 a 20 letras sin tilde, números, punto o guion.'),
        campo('correo', 'Correo', { type: 'email', autocomplete: 'username', maxlength: 200 }),
        claveNueva('contrasena')
      ],
      boton: 'Crear cuenta',
      contexto: 'registro',
      async enviar(v) {
        await Nube.registrar({ correo: v.correo.trim(), contrasena: v.contrasena, nombre: v.nombre.trim(), codigo: v.codigo.trim() });
        await iniciar({ sumarLocal: true });
        pintarCuenta();
        pintarMenu();
      },
      pie: el('div', {},
        el('p', { class: 'mut' }, 'Se guardan tu correo, tu nombre de usuario, los pasos que marcas y tus mensajes. El administrador puede ver tu progreso y tus mensajes.'),
        el('p', { class: 'mut' }, '¿Ya tienes cuenta? ', enlaceBoton('Entra', verEntrar)))
    }));
  }

  async function verDosPasos(destino) {
    destino.replaceChildren(el('p', { class: 'mut' }, 'Cargando…'));
    const lista = await Nube.factores();
    const activo = lista.find(f => f.factor_type === 'totp' && f.status === 'verified');
    const codigo = campo('codigo2', 'Código de 6 cifras', { inputmode: 'numeric', autocomplete: 'one-time-code', pattern: '[0-9]{6}', maxlength: 6 });
    const terminar = async (id, v) => {
      await Nube.verificarFactor(id, v.codigo2);
      gente = await Nube.perfiles();
      await mirarAvisos();
      pintarCuenta();
      if (vistaActual() === 'chat') pintarChat();
    };
    if (activo) {
      destino.replaceChildren(formulario({
        titulo: 'Verificación en dos pasos', intro: 'Escribe el código de tu aplicación de autenticación.',
        campos: [codigo], boton: 'Verificar', contexto: 'codigo', enviar: v => terminar(activo.id, v)
      }));
      return;
    }
    const f = await Nube.crearFactor();
    const qr = f.totp.qr_code.startsWith('data:') ? f.totp.qr_code : 'data:image/svg+xml;utf-8,' + encodeURIComponent(f.totp.qr_code);
    destino.replaceChildren(formulario({
      titulo: 'Activa la verificación en dos pasos',
      intro: 'El panel de administración la exige. Escanea el código con una aplicación de autenticación y escribe las 6 cifras que muestre.',
      campos: [
        el('img', { class: 'qr', src: qr, alt: 'Código QR para la aplicación de autenticación', width: 200, height: 200 }),
        el('p', { class: 'mut' }, 'Si no puedes escanearlo, escribe esta clave: ', el('code', {}, f.totp.secret)),
        codigo
      ],
      boton: 'Activar', contexto: 'codigo', enviar: v => terminar(f.id, v)
    }));
  }

  // Copias cifradas con AES-GCM y una clave derivada de la contraseña
  const aTexto = b => { let s = ''; for (const x of new Uint8Array(b)) s += String.fromCharCode(x); return btoa(s); };
  const aBytes = t => Uint8Array.from(atob(t), x => x.charCodeAt(0));
  async function claveCopia(contrasena, sal, uso) {
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(contrasena), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: sal, iterations: 600000 }, base, { name: 'AES-GCM', length: 256 }, false, [uso]);
  }
  async function cifrar(texto, contrasena) {
    const sal = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
    const datos = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await claveCopia(contrasena, sal, 'encrypt'), new TextEncoder().encode(texto));
    return JSON.stringify({ version: 1, sal: aTexto(sal), iv: aTexto(iv), datos: aTexto(datos) });
  }
  async function descifrar(archivo, contrasena) {
    const c = JSON.parse(archivo);
    return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: aBytes(c.iv) }, await claveCopia(contrasena, aBytes(c.sal), 'decrypt'), aBytes(c.datos)));
  }

  function bloquesCopia() {
    return [
      formulario({
        titulo: 'Copia de seguridad',
        intro: 'Incluye perfiles, progreso y mensajes, cifrados con la contraseña que elijas. Sin ella no se puede abrir.',
        campos: [claveNueva('copia-clave', 'Contraseña de la copia')],
        boton: 'Descargar copia cifrada',
        async enviar(v, estado, f) {
          const datos = await Nube.copia();
          Progreso.guardarArchivo(`copia-kit-${datos.fecha.slice(0, 10)}.json`, await cifrar(JSON.stringify(datos), v['copia-clave']));
          f.reset();
          estado.textContent = 'Copia creada.';
        }
      }),
      formulario({
        titulo: 'Abrir una copia',
        intro: 'Descarga la copia descifrada para recuperar datos con supabase/restaurar.sql. Borra ese archivo al terminar.',
        campos: [
          campo('copia-archivo', 'Archivo', { type: 'file', accept: '.json' }),
          campo('copia-abrir', 'Contraseña de la copia', { type: 'password', autocomplete: 'off', maxlength: 72 })
        ],
        boton: 'Abrir copia',
        async enviar(v, estado, f) {
          let texto;
          try { texto = await descifrar(await v['copia-archivo'].text(), v['copia-abrir']); }
          catch { estado.textContent = 'La contraseña no es correcta o el archivo está dañado.'; return; }
          Progreso.guardarArchivo('copia-descifrada.json', texto);
          f.reset();
          estado.textContent = 'Copia abierta.';
        }
      })
    ];
  }

  function bloqueAdmin() {
    const caja = el('section', { class: 'tarjeta' });
    if (!verificado()) {
      verDosPasos(caja).catch(e => caja.replaceChildren(el('p', { class: 'estado' }, mensajeError(e))));
      return caja;
    }
    const salida = el('p', { class: 'estado', role: 'status' });
    caja.append(
      el('h2', {}, 'Administración'),
      el('p', { class: 'mut' }, 'Cada código sirve para una sola cuenta y caduca a los 7 días.'),
      el('div', { class: 'row' },
        el('button', {
          class: 'b p', onclick: async () => {
            try {
              const c = await Nube.crearInvitacion();
              salida.replaceChildren('Código: ', el('code', {}, c), ' ',
                enlaceBoton('Copiar', e => navigator.clipboard.writeText(c).then(() => { e.target.textContent = 'Copiado'; }, () => {})));
            } catch (e) { salida.textContent = mensajeError(e); }
          }
        }, 'Crear invitación')),
      salida);
    return caja;
  }

  function pintarCuenta() {
    if (!Nube.activa) {
      $('#cuenta').replaceChildren(el('div', { class: 'tarjeta' },
        el('h2', {}, 'Las cuentas no están disponibles'),
        el('p', { class: 'mut' }, 'Puedes usar todo el manual. Tu progreso se guarda en este navegador.')));
      return;
    }
    if (!yo) return verEntrar();
    const { pasos, proyectos } = Progreso.resumen(Progreso.hechos);
    $('#cuenta').replaceChildren(
      el('section', { class: 'tarjeta' },
        el('h2', {}, yo.nombre),
        el('p', { class: 'mut' }, soyAdmin() ? 'Administrador' : `${pasos.hechos} de ${pasos.total} pasos de instalación y ${proyectos.filter(p => p.hechos === p.total).length} de ${proyectos.length} proyectos terminados`),
        el('div', { class: 'row' },
          el('a', { class: 'b p', href: '#chat' }, 'Ir a mensajes'),
          el('button', { class: 'b', onclick: salir }, 'Cerrar sesión'))),
      ...(soyAdmin() ? [bloqueAdmin(), ...(verificado() ? bloquesCopia() : [])] : []),
      formulario({
        titulo: 'Cambiar contraseña',
        campos: [claveNueva('nueva', 'Contraseña nueva')],
        boton: 'Guardar contraseña',
        async enviar(v, estado, f) {
          await Nube.cambiarContrasena(v.nueva);
          f.reset();
          estado.textContent = 'Contraseña cambiada.';
        }
      }));
  }

  // Mensajes

  const nombreDe = id => (gente.find(p => p.id === id) || {}).nombre || 'Usuario';
  const cuantos = (c, k) => avisos.filter(a => a.conversacion === c && (!k || a.canal === k)).reduce((s, a) => s + Number(a.cuantos), 0);
  const globo = n => n ? el('span', { class: 'globo', 'aria-label': n + ' sin leer' }, String(n)) : null;

  function pintarListas() {
    if (!$('#ch-canales')) return;
    $('#ch-gente').replaceChildren(...(soyAdmin() ? [
      el('h2', {}, 'Alumnos'),
      ...gente.filter(p => p.rol === 'alumno').map(p => el('button', {
        'aria-pressed': String(p.id === alumno), onclick: () => abrir(p.id, canal)
      }, el('span', { class: 'cara', 'aria-hidden': 'true' }, p.nombre[0].toUpperCase()), el('span', { class: 'nom' }, p.nombre), globo(cuantos(p.id))))
    ] : []));
    $('#ch-canales').replaceChildren(
      el('h2', {}, 'Canales'),
      ...Object.entries(CANALES).map(([k, t]) => el('button', {
        'aria-pressed': String(k === canal), disabled: !alumno, onclick: () => abrir(alumno, k)
      }, el('span', { class: 'alm', 'aria-hidden': 'true' }, '#'), el('span', { class: 'nom' }, t), alumno && globo(cuantos(alumno, k)))));
  }

  const dia = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
  const hora = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit' });

  function pintarMensajes(filas) {
    const caja = $('#ch-lista');
    const alFinal = caja.scrollHeight - caja.scrollTop - caja.clientHeight < 80;
    const nodos = [];
    let antes = null;
    for (const m of filas) {
      const f = new Date(m.creado);
      const hoy = dia.format(f);
      const nuevoDia = !antes || antes.dia !== hoy;
      if (nuevoDia) nodos.push(el('p', { class: 'dia' }, hoy));
      const seguido = !nuevoDia && antes.autor === m.autor && f - antes.fecha < 300000;
      nodos.push(el('article', { class: 'msj' + (seguido ? ' seg' : '') },
        !seguido && el('span', { class: 'cara', 'aria-hidden': 'true' }, nombreDe(m.autor)[0].toUpperCase()),
        el('div', {},
          !seguido && el('p', { class: 'quien' }, el('b', {}, nombreDe(m.autor)), el('time', { datetime: m.creado }, hora.format(f))),
          el('p', { class: 'txt' }, m.texto)),
        m.autor === yo.id && el('button', {
          class: 'enlace quitar', 'aria-label': 'Borrar mensaje',
          onclick: async e => {
            if (e.target.dataset.ok) { await Nube.borrarMensaje(m.id).catch(() => {}); cargarMensajes(); }
            else { e.target.dataset.ok = 1; e.target.textContent = '¿Seguro?'; }
          }
        }, 'Borrar')));
      antes = { autor: m.autor, fecha: f, dia: hoy };
    }
    caja.replaceChildren(...(nodos.length ? nodos : [el('p', { class: 'vacio mut' }, 'Todavía no hay mensajes en este canal')]));
    if (alFinal) caja.scrollTop = caja.scrollHeight;
  }

  async function cargarMensajes(primera) {
    if (!alumno || !yo) return;
    const mio = primera ? ++turno : turno;
    let filas;
    try {
      filas = (await Nube.mensajes(alumno, canal)).reverse();
    } catch (e) {
      if (mio === turno && $('#ch-estado')) $('#ch-estado').textContent = mensajeError(e);
      return;
    }
    if (mio !== turno || !$('#ch-lista')) return;
    if (primera) $('#ch-estado').textContent = '';
    const lista = filas.map(m => m.id).join();
    if (primera || lista !== ultimaLista) {
      ultimaLista = lista;
      pintarMensajes(filas);
      if (primera) $('#ch-lista').scrollTop = $('#ch-lista').scrollHeight;
    }
    if (filas.length && cuantos(alumno, canal) + (filas.at(-1).autor !== yo.id ? 1 : 0)) {
      const c = alumno, k = canal, ultimo = filas.at(-1).id;
      if (cargarMensajes.leido !== c + k + ultimo) {
        cargarMensajes.leido = c + k + ultimo;
        await Nube.leido(c, k, ultimo).catch(() => {});
        mirarAvisos();
      }
    }
  }

  function pintarAvance() {
    const caja = $('#ch-avance');
    if (!caja) return;
    if (!alumno) return caja.replaceChildren();
    const { pasos, proyectos } = Progreso.resumen(alumno === yo.id ? Progreso.hechos : avances.get(alumno) || {});
    const barra = (t, h, n) => el('li', { class: h === n ? 'fin' : '' },
      el('span', {}, t), el('span', { class: 'min' }, `${h}/${n}`), el('progress', { value: h, max: n, 'aria-label': t }));
    caja.replaceChildren(el('details', { open: innerWidth > 1000 },
      el('summary', {}, alumno === yo.id ? 'Mi progreso' : `Progreso de ${nombreDe(alumno)}`),
      el('ul', {}, barra('Instalación', pasos.hechos, pasos.total), ...proyectos.map(p => barra(p.titulo, p.hechos, p.total)))));
  }

  async function cargarAvance() {
    if (soyAdmin()) {
      try {
        const m = new Map();
        for (const f of await Nube.progreso()) {
          if (!m.has(f.usuario)) m.set(f.usuario, {});
          m.get(f.usuario)[f.paso] = 1;
        }
        avances = m;
      } catch { return; }
    }
    pintarAvance();
  }

  function abrir(quien, cual) {
    alumno = quien;
    canal = cual;
    $('#ch-titulo').textContent = CANALES[canal] + (soyAdmin() ? ' con ' + nombreDe(alumno) : '');
    $('#ch-lista').replaceChildren(el('p', { class: 'vacio mut' }, 'Cargando…'));
    $('#ch-form').hidden = false;
    $('#ch-compartir').hidden = soyAdmin() || canal !== 'progreso';
    pintarListas();
    pintarAvance();
    cargarMensajes(true);
  }

  function miResumen() {
    const { pasos, proyectos } = Progreso.resumen(Progreso.hechos);
    const listos = proyectos.filter(p => p.hechos === p.total);
    const enMarcha = proyectos.filter(p => p.hechos && p.hechos < p.total);
    return [
      `Instalación: ${pasos.hechos} de ${pasos.total} pasos`,
      `Proyectos terminados: ${listos.length} de ${proyectos.length}${listos.length ? ` (${listos.map(p => p.titulo).join(', ')})` : ''}`,
      ...(enMarcha.length ? [`En marcha: ${enMarcha.map(p => `${p.titulo}, ${p.hechos} de ${p.total}`).join('; ')}`] : [])
    ].join('\n');
  }

  async function enviarMensaje(texto) {
    $('#ch-estado').textContent = '';
    try {
      await Nube.escribir(alumno, canal, texto);
      await cargarMensajes(true);
      return true;
    } catch (e) {
      $('#ch-estado').textContent = mensajeError(e, 'mensaje');
      return false;
    }
  }

  function pintarChat() {
    const caja = $('#chat');
    clearInterval(relojChat);
    if (!yo) { location.hash = 'cuenta'; return; }
    if (soyAdmin() && !verificado()) {
      const c = el('div', { class: 'tarjeta estrecha' });
      caja.replaceChildren(c);
      verDosPasos(c).catch(e => c.replaceChildren(el('p', { class: 'estado' }, mensajeError(e))));
      return;
    }
    const texto = el('textarea', { id: 'ch-texto', rows: 1, maxlength: 2000, 'aria-label': 'Mensaje', placeholder: 'Escribe un mensaje' });
    const form = el('form', { id: 'ch-form', hidden: true }, texto, el('button', { class: 'b p', type: 'submit' }, 'Enviar'));
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const t = texto.value.trim();
      if (!t || form.dataset.enviando) return;
      form.dataset.enviando = 1;
      if (await enviarMensaje(t)) texto.value = '';
      delete form.dataset.enviando;
      texto.focus();
    });
    texto.addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && matchMedia('(pointer:fine)').matches) { e.preventDefault(); form.requestSubmit(); }
    });
    caja.replaceChildren(el('div', { class: 'sala' },
      el('nav', { class: 'lado', 'aria-label': 'Conversaciones' }, el('div', { id: 'ch-gente' }), el('div', { id: 'ch-canales' })),
      el('section', { class: 'hilo' },
        el('header', { class: 'cabh' }, el('h1', { id: 'ch-titulo' }, 'Mensajes'),
          el('button', { class: 'b', id: 'ch-compartir', hidden: true, onclick: () => enviarMensaje(miResumen()) }, 'Compartir mi progreso')),
        el('div', { id: 'ch-lista', role: 'log', 'aria-live': 'polite', tabindex: '0' },
          el('p', { class: 'vacio mut' }, gente.some(p => p.rol === 'alumno') ? 'Elige un alumno para ver sus mensajes' : 'Crea una invitación en tu cuenta para añadir al primer alumno')),
        el('p', { id: 'ch-estado', class: 'estado', role: 'alert' }), form),
      el('aside', { id: 'ch-avance' })));
    if (!alumno && soyAdmin()) alumno = (gente.find(p => p.rol === 'alumno') || {}).id || null;
    if (alumno) abrir(alumno, canal); else pintarListas();
    cargarAvance();
    let vuelta = 0;
    relojChat = setInterval(async () => {
      if (document.hidden) return;
      cargarMensajes();
      if (++vuelta % 5 === 0) {
        if (soyAdmin()) { try { gente = await Nube.perfiles(); } catch {} }
        cargarAvance();
        mirarAvisos();
      }
    }, 4000);
  }

  // Vistas

  const vistaActual = () => location.hash.slice(1);
  function mostrar() {
    clearInterval(relojChat);
    if (vistaActual() === 'cuenta') pintarCuenta();
    if (vistaActual() === 'chat') pintarChat();
  }

  (async () => {
    if (Nube.activa && Nube.haySesionGuardada()) {
      try {
        await Nube.renovar();
        await iniciar();
      } catch (e) {
        yo = null;
        if (e.estado === 0) avisar('No hay conexión con tu cuenta. El manual funciona igual.');
      }
    }
    pintarMenu();
    mostrar();
    window.addEventListener('hashchange', mostrar);
  })();
}
