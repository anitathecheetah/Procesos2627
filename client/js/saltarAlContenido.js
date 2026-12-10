// Enlace «Saltar al contenido»: primer elemento que alcanza el teclado, para no recorrer la barra lateral en cada página.
// El enrutado usa la parte # de la dirección, así que el enlace no cambia la dirección: solo mueve el foco a <main>.
const enlace = document.getElementById("saltar-contenido");
const principal = document.getElementById("contenido");
enlace?.addEventListener("click", (evento) => {
  evento.preventDefault();
  principal?.focus();
  principal?.scrollIntoView?.({ block: "start" });
});
