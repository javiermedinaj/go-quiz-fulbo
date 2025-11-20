import { Link, useLocation } from "react-router-dom"
import { useState } from "react"
import { Menu } from "lucide-react"
export function Header() {
  const location = useLocation()
  const [isMenuOpen, setIsMenuOpen] = useState(false)

  const isActive = (path: string) => {
    return location.pathname === path
  }

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen)
  }

  const closeMenu = () => {
    setIsMenuOpen(false)
  }

  const menuItems = [
    { path: "/", label: "Inicio" },
    { path: "/nationality-quiz", label: "Nacionalidad" },
   
    { path: "/age-quiz", label: "Edades",  },
    { path: "/bingo-game", label: "Bingo" },
    { path: "/stats-quiz", label: "Estadísticas" }
  ]

  return (
    <>
      <nav className="sticky top-0 z-50 bg-black/95 backdrop-blur-sm border-b border-white/10">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between h-16">
            <Link to="/" className="flex items-center space-x-2 hover:opacity-80 transition-opacity">
              <img 
                src="/pelota.png" 
                alt="Football Trivia Pro" 
                className="h-8 w-8 bg-white rounded-full"
              />
             
            </Link>

            {/* Menu de navegación - Desktop */}
            <div className="hidden md:flex items-center space-x-6">
              {menuItems.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                    isActive(item.path) 
                      ? 'bg-primary text-white' 
                      : 'text-white hover:text-primary hover:bg-white/10'
                  }`}
                >
                  {item.label}
                </Link>
              ))}
            </div>

            {/* Botón hamburguesa - Mobile */}
            <button
              onClick={toggleMenu}
              className="md:hidden p-2 rounded-md text-white hover:bg-white/10 transition-colors"
              aria-label="Toggle menu"
            >
              <Menu className="w-6 h-6" />
                
               
            
            </button>
          </div>

          {/* Menu móvil */}
          {isMenuOpen && (
            <div className="md:hidden">
              <div className="px-2 pt-2 pb-3 space-y-1 bg-black/95 backdrop-blur-sm border-t border-white/10">
                {menuItems.map((item) => (
                  <Link
                    key={item.path}
                    to={item.path}
                    onClick={closeMenu}
                    className={`block px-3 py-2 rounded-md text-base font-medium transition-colors ${
                      isActive(item.path) 
                        ? 'bg-primary text-white' 
                        : 'text-white hover:text-primary hover:bg-white/10'
                    }`}
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </nav>
    </>
  )
}