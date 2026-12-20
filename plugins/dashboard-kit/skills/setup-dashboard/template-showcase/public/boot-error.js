// Shows a plain message if the app fails before it can render anything (a script
// error, or a script or stylesheet that did not load), so a broken load is never a
// blank page. A separate classic script, not inline, so the Data App CSP allows it.
// The message is localized at build time: data-boot-error on <html>, from the
// locale messages (app.loadFailed). Details go to the console only; the screen
// never shows raw error text (DESIGN.md: Data Presentation).
;(function () {
  window.addEventListener(
    "error",
    function (event) {
      var root = document.getElementById("root")
      if (!root || root.childElementCount > 0) return
      var target = event.target
      var file = target && (target.src || target.href)
      console.error("[boot] the dashboard failed to load:", file || event.error || event.message)
      root.style.cssText = "padding:24px;font:14px system-ui,sans-serif"
      root.textContent = document.documentElement.getAttribute("data-boot-error") || ""
    },
    true
  )
})()
