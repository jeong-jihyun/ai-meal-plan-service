import { Icon } from "./icons";
import type { IconName } from "./icons";

export function Soon({ icon, title, step, items }: { icon: IconName; title: string; step: number; items: string[] }) {
  return (
    <div className="narrow">
      <header className="page-head"><div><p className="eyebrow">COMING SOON</p><h1>{title}</h1></div></header>
      <section className="soon">
        <Icon name={icon} size={32} />
        <h2>{step}단계에서 열려요</h2>
        <ul>{items.map((x) => <li key={x}>{x}</li>)}</ul>
      </section>
    </div>
  );
}
