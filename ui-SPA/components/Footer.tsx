import { ArrowUpRight, Github, Terminal } from "lucide-react";

const repoUrl = "https://github.com/DavisNoah02/JESUS_CLI";

export function Footer() {
  return <footer className="site-footer section-wrap">
    <div className="footer-main"><a href="#top" className="brand"><span className="brand-mark"><Terminal size={17} /></span><span>jesuschrist</span></a><p>Scripture in your terminal — built for quiet focus and developer productivity.</p></div>
    <div className="footer-links"><div><span className="footer-label">Product</span><a href="#features">Features</a><a href="#commands">Commands</a><a href="#themes">Themes</a></div><div><span className="footer-label">Resources</span><a href={`${repoUrl}/tree/main/docs`} target="_blank" rel="noreferrer">Documentation <ArrowUpRight size={12} /></a><a href="https://www.npmjs.com/package/jesuschrist" target="_blank" rel="noreferrer">npm package <ArrowUpRight size={12} /></a></div><div><span className="footer-label">Open source</span><a href={repoUrl} target="_blank" rel="noreferrer"><Github size={13} /> GitHub</a><a href={`${repoUrl}/issues`} target="_blank" rel="noreferrer">Issues <ArrowUpRight size={12} /></a></div></div>
    <div className="footer-bottom"><span>MIT License</span><span>jesuschrist v0.1.1</span><span>Built for God&apos;s glory</span></div>
  </footer>;
}
