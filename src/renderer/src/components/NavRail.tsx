import { MoreHorizontal, Search } from 'lucide-react'
import { useStore } from '../store'
import { usePages, type PageDef } from '../plugins/registry'
import { useIsNarrow } from '../lib/narrow'

/** pages that keep their own button in the phone's bottom bar; everything else goes under "Mehr" */
const PHONE_SLOTS = 4

export function NavRail(): React.JSX.Element {
  const page = useStore((s) => s.page)
  const setPage = useStore((s) => s.setPage)
  const openPalette = useStore((s) => s.openPalette)
  const more = useStore((s) => s.navMore)
  const setMore = useStore((s) => s.setNavMore)
  const pages = usePages()
  const narrow = useIsNarrow()

  const item = ({ id, label, icon: Icon, hint }: PageDef): React.JSX.Element => (
    <button
      key={id}
      className={`rail-item ${page === id ? 'active' : ''}`}
      onClick={() => setPage(id)}
      title={hint ? `${label} (${hint})` : label}
      aria-current={page === id ? 'page' : undefined}
    >
      <Icon size={20} strokeWidth={1.8} />
      <span>{label}</span>
    </button>
  )

  const top = pages.filter((p) => p.position !== 'bottom')
  const bottom = pages.filter((p) => p.position === 'bottom')

  if (narrow) {
    const main = top.slice(0, PHONE_SLOTS)
    const rest = [...top.slice(PHONE_SLOTS), ...bottom]
    const restActive = rest.some((p) => p.id === page)
    return (
      <nav className="rail" aria-label="Hauptnavigation">
        {main.map(item)}
        <button
          className={`rail-item ${restActive || more ? 'active' : ''}`}
          onClick={() => setMore(!more)}
          aria-expanded={more}
          aria-haspopup="menu"
          title="Mehr"
        >
          <MoreHorizontal size={20} strokeWidth={1.8} />
          <span>Mehr</span>
        </button>
        {more && (
          <>
            <div className="nav-more-backdrop" onClick={() => setMore(false)} />
            <div className="nav-more" role="menu" aria-label="Mehr">
              {rest.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  role="menuitem"
                  className={`nav-more-item ${page === id ? 'active' : ''}`}
                  onClick={() => setPage(id)}
                >
                  <Icon size={20} strokeWidth={1.8} />
                  <span>{label}</span>
                </button>
              ))}
              <button
                role="menuitem"
                className="nav-more-item"
                onClick={() => {
                  setMore(false)
                  openPalette()
                }}
              >
                <Search size={20} strokeWidth={1.8} />
                <span>Suchen</span>
              </button>
            </div>
          </>
        )}
      </nav>
    )
  }

  return (
    <nav className="rail" aria-label="Hauptnavigation">
      {top.map(item)}
      <div className="rail-spacer" />
      <button className="rail-item" onClick={openPalette} title="Suchen & Befehle (Strg+K)">
        <Search size={20} strokeWidth={1.8} />
        <span>Suchen</span>
      </button>
      {bottom.map(item)}
    </nav>
  )
}
