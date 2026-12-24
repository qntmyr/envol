/**
 * Script « Drive » de Travelpayouts, à placer dans le <head> de chaque page.
 * Le code est propre au projet envol-lemon.vercel.app : il n'est donc émis que
 * sur le site en production, pas en local ni sur les aperçus.
 */
const LOADER = `(function () {
  var script = document.createElement("script");
  script.async = 1;
  script.setAttribute("data-cmp-ab", "2");
  script.src = "https://emrldtp.cc/NjI0MTc1.js?t=624175";
  document.head.appendChild(script);
})();`;

export function TravelpayoutsDrive() {
  if (process.env.VERCEL_ENV !== "production") return null;
  return (
    <script
      data-noptimize="1"
      data-cfasync="false"
      data-no-defer="1"
      data-cmp-ab="2"
      dangerouslySetInnerHTML={{ __html: LOADER }}
    />
  );
}
