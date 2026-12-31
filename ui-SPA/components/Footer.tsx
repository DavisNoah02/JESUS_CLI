import { ArrowUpRight, Github } from "lucide-react";
import Image from "next/image";

const repoUrl = "https://github.com/DavisNoah02/JESUS_CLI";
const currentYear = new Date().getFullYear();

export function Footer() {
  return <footer className="site-footer section-wrap">
    <div className="footer-grid">
      <div className="footer-profile">
    
        <div className="footer-attribution" aria-hidden="true"><span /><span>Crafted by Noah</span><span /></div>
        <a href="#top" className="footer-wordmark">jesuschrist</a>
        <p>Scripture in your terminal — built for quiet focus and developer productivity.</p>
      </div>
      <div className="footer-links">
        <nav aria-label="Product links"><span className="footer-label">Product</span><a href="#features">Features</a><a href="#commands">Commands</a><a href="#themes">Themes</a></nav>
        <nav aria-label="Resource links"><span className="footer-label">Resources</span><a href={`${repoUrl}/tree/main/docs`} target="_blank" rel="noreferrer">Documentation <ArrowUpRight size={12} /></a><a href="https://www.npmjs.com/package/jesuschrist" target="_blank" rel="noreferrer">npm package <ArrowUpRight size={12} /></a></nav>
        <nav aria-label="Open source links"><span className="footer-label">Open source</span><a href={repoUrl} target="_blank" rel="noreferrer"><Github size={13} /> GitHub</a><a href={`${repoUrl}/issues`} target="_blank" rel="noreferrer">Issues <ArrowUpRight size={12} /></a></nav>
      </div>
    </div>
    <div className="footer-bottom"><a href="https://noahdave-com.vercel.app" className="footer-signature" target="_blank" rel="noreferrer" aria-label="Visit Noah Dave&apos;s portfolio"><Image className="footer-signature-image" src="/profile.png" alt="Noah" width={24} height={24} /><span>Noah Dave</span><ArrowUpRight size={12} aria-hidden="true" /></a><span>© {currentYear} jesuschrist contributors · MIT License</span><span>Built for God&apos;s glory</span></div>
  </footer>;
}
