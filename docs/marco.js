// Impide que otra web muestre esta dentro de un marco
if (window.top !== window.self) {
  document.documentElement.hidden = true;
  try { window.top.location = window.self.location.href; } catch {}
}
