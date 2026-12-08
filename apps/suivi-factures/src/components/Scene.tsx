// Scène animée de la page d'accueil : un graphe de nœuds reliés, posé sur deux sphères diffuses.
// Du SVG pur, sans image ni bibliothèque. Chaque app remplace `nodes` et `links` par ce qu'elle veut montrer.

type Node = { id: string; label?: string; x: number; y: number; size?: number };
type Props = { nodes: Node[]; links: [from: string, to: string][]; caption: string };

export function Scene({ nodes, links, caption }: Props) {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  return (
    <figure className="m-0">
      <svg viewBox="0 0 400 300" role="img" aria-label={caption} className="h-auto w-full">
        <defs>
          <radialGradient id="scene-orb" cx="35%" cy="30%" r="75%">
            <stop offset="0" stopColor="#ede9fe" stopOpacity="0.9" />
            <stop offset="0.45" stopColor="#a78bfa" stopOpacity="0.55" />
            <stop offset="1" stopColor="#7c6cf6" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="scene-node" cx="35%" cy="30%" r="70%">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="1" stopColor="#a78bfa" />
          </radialGradient>
          <filter id="scene-soft" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="14" />
          </filter>
          <filter id="scene-glow" x="-200%" y="-200%" width="500%" height="500%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <g className="scene-float">
          <circle cx="255" cy="175" r="95" fill="url(#scene-orb)" filter="url(#scene-soft)" opacity="0.55" />
          <circle cx="135" cy="110" r="60" fill="url(#scene-orb)" filter="url(#scene-soft)" opacity="0.4" />
        </g>
        {links.map(([from, to]) => {
          const a = byId.get(from);
          const b = byId.get(to);
          if (!a || !b) return null;
          const strong = Boolean(a.label && b.label);
          return (
            <line
              key={`${from}-${to}`}
              x1={a.x} y1={a.y} x2={b.x} y2={b.y}
              stroke="var(--color-pulse)"
              strokeOpacity={strong ? 0.9 : 0.28}
              strokeWidth={strong ? 1.6 : 1}
              strokeLinecap="round"
              className={strong ? "scene-flow" : undefined}
            />
          );
        })}
        {nodes.map((node, index) => (
          <g key={node.id}>
            <circle
              cx={node.x} cy={node.y} r={node.size ?? (node.label ? 7 : 3)}
              fill="url(#scene-node)" filter={node.label ? "url(#scene-glow)" : undefined}
              className={node.label ? undefined : "scene-blink"} style={{ animationDelay: `${index * -0.37}s` }}
            />
            {node.label && (
              <text x={node.x} y={node.y - 18} textAnchor="middle" fontSize="17" fill="var(--color-fg)" fontFamily="var(--font-display)">
                {node.label}
              </text>
            )}
          </g>
        ))}
      </svg>
      <figcaption className="sr-only">{caption}</figcaption>
    </figure>
  );
}
