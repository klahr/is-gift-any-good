// UI entry point. Features render into the page's main area from here.
function init(root) {
  root.dataset.ready = "true";
}

init(document.getElementById("app"));
