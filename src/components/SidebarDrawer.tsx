import React from 'react';
import {
  ArrowLeft,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  LogOut,
  School,
  UserCheck,
  Users,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import type { EducatorIdentity, NavSectionId, UserRole } from '../types/education';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { PWAInstallButton } from './PWAInstallButton';
import { ResilientImage } from './ResilientImage';

export interface NavItemConfig {
  id: NavSectionId;
  order: number;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

export interface NavCategoryConfig {
  categoryTitle: string;
  items: NavItemConfig[];
}

export function getNavCategories(roleFonction: UserRole, isSuperAdmin: boolean = false): NavCategoryConfig[] {
  if (isSuperAdmin) {
    return [
      {
        categoryTitle: 'ADMINISTRATION CENTRALE',
        items: [
          { id: 'ecoles', order: 1, label: 'Écoles', icon: School },
        ],
      },
      {
        categoryTitle: 'ANALYSE & STATISTIQUES',
        items: [
          { id: 'rapportsActivites', order: 2, label: 'Rapport des activités', icon: BarChart3 },
        ],
      },
      {
        categoryTitle: 'DOMAINES MÉTIER',
        items: [
          { id: 'scolarite', order: 3, label: 'Scolarité', icon: School },
          { id: 'personnel', order: 4, label: 'Personnel', icon: Users },
        ],
      },
      {
        categoryTitle: 'MON ESPACE',
        items: [
          { id: 'identite', order: 5, label: 'Mon compte', icon: UserCheck },
        ],
      },
    ];
  }

  if (roleFonction === 'Directeur') {
    return [
      {
        categoryTitle: 'ANALYSE & STATISTIQUES',
        items: [
          { id: 'rapportsActivites', order: 1, label: 'Rapport des activités', icon: BarChart3 },
        ],
      },
      {
        categoryTitle: 'DOMAINES MÉTIER',
        items: [
          { id: 'scolarite', order: 2, label: 'Scolarité', icon: School },
          { id: 'personnel', order: 3, label: 'Personnel', icon: Users },
        ],
      },
      {
        categoryTitle: 'MON ESPACE',
        items: [
          { id: 'identite', order: 4, label: 'Mon compte', icon: UserCheck },
        ],
      },
    ];
  }

  return [
    {
      categoryTitle: 'DOMAINES MÉTIER',
      items: [
        { id: 'scolarite', order: 1, label: 'Scolarité', icon: School },
        { id: 'personnel', order: 2, label: 'Personnel', icon: Users },
      ],
    },
    {
      categoryTitle: 'MON ESPACE',
      items: [
        { id: 'identite', order: 3, label: 'Mon compte', icon: UserCheck },
      ],
    },
  ];
}

export function getNavItems(roleFonction: UserRole, isSuperAdmin: boolean = false): NavItemConfig[] {
  return getNavCategories(roleFonction, isSuperAdmin).flatMap((cat) => cat.items);
}

interface SidebarDrawerProps {
  activeSection: NavSectionId;
  onSelectSection: (section: NavSectionId) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  desktopCollapsed: boolean;
  onToggleDesktopCollapse: () => void;
  identity: EducatorIdentity;
  onLogout: () => void;
  isSuperAdmin?: boolean;
  isInspectingTeacher?: boolean;
  onExitTeacherInspection?: () => void;
}

export const SidebarDrawer: React.FC<SidebarDrawerProps> = ({
  activeSection,
  onSelectSection,
  mobileOpen,
  onCloseMobile,
  desktopCollapsed,
  onToggleDesktopCollapse,
  identity,
  onLogout,
  isSuperAdmin = false,
  isInspectingTeacher = false,
  onExitTeacherInspection,
}) => {
  const isOnline = useOnlineStatus();
  const navCategories = getNavCategories(identity.roleFonction ?? 'Enseignant', isSuperAdmin);

  const handleNavigate = (id: NavSectionId) => {
    onSelectSection(id);
    onCloseMobile();
  };

  const renderNavList = (isCollapsed: boolean) => (
    <nav aria-label="Navigation principale" className="flex-1 space-y-3 overflow-y-auto px-3 py-3">
      {navCategories.map((cat, catIdx) => (
        <div key={catIdx} className="space-y-1">
          {!isCollapsed && (
            <h3 className="px-3 pt-2.5 pb-1 font-display text-[10px] font-bold tracking-wider text-slate-500 uppercase">
              {cat.categoryTitle}
            </h3>
          )}
          {cat.items.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                title={isCollapsed ? item.label : undefined}
                aria-label={item.label}
                aria-current={isActive ? 'page' : undefined}
                className={`group flex min-h-[40px] w-full items-center gap-3 rounded-xl px-3 py-1.5 text-left transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${
                  isActive
                    ? 'bg-teal-700 font-semibold text-white'
                    : 'font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                } ${isCollapsed ? 'justify-center px-2' : ''}`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? 'text-white' : 'text-slate-500 group-hover:text-teal-700'
                  }`}
                />
                {!isCollapsed && (
                  <span className="leading-snug text-[13px] truncate">
                    {item.label}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      ))}
    </nav>
  );

  const renderSidebarFooter = (isCollapsed: boolean) => (
    <div className="border-t border-slate-200 p-3 space-y-2.5">
      {isCollapsed ? (
        <div className="flex flex-col items-center gap-2">
          <span title={isOnline ? 'En ligne' : 'Hors connexion'}>
            {isOnline ? (
              <Wifi className="h-4 w-4 text-teal-700" aria-label="Connecté" />
            ) : (
              <WifiOff className="h-4 w-4 text-amber-700" aria-label="Hors connexion" />
            )}
          </span>
          <button
            type="button"
            onClick={onLogout}
            aria-label="Se déconnecter"
            title="Se déconnecter"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-3 rounded-xl bg-slate-50 px-3 py-2.5 border border-slate-200/80">
          <ResilientImage
            src={identity.photoUrl}
            alt={`${identity.prenoms} ${identity.nom}`.trim() || 'Profil'}
            fallbackLabel={`${identity.prenoms} ${identity.nom}`.trim() || 'ME'}
            className="h-9 w-9 shrink-0 rounded-full object-cover border border-slate-200"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-slate-900">
              {`${identity.prenoms} ${identity.nom}`.trim() || identity.roleFonction}
            </p>
            <p className="truncate text-[11px] text-slate-500 tabular-nums">
              {identity.anneeScolaire} · {isOnline ? 'En ligne' : 'Hors ligne'}
            </p>
          </div>
          {isOnline ? (
            <Wifi className="h-4 w-4 shrink-0 text-teal-700" aria-label="Connecté" />
          ) : (
            <WifiOff className="h-4 w-4 shrink-0 text-amber-700" aria-label="Hors connexion" />
          )}
        </div>
      )}

      <div className={isCollapsed ? 'flex justify-center' : 'flex items-center gap-2'}>
        <PWAInstallButton compact={isCollapsed} />
        {!isCollapsed &&
          (isInspectingTeacher && onExitTeacherInspection ? (
            <button
              type="button"
              onClick={() => {
                onCloseMobile();
                onExitTeacherInspection();
              }}
              aria-label="Retour au compte Directeur"
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-amber-600 px-3 py-2 text-xs font-semibold text-white hover:bg-amber-700 whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Compte Directeur</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onLogout}
              aria-label="Se déconnecter"
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <LogOut className="h-4 w-4 text-slate-500" />
              <span>Quitter</span>
            </button>
          ))}
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Off-Canvas Collapsible Left Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            type="button"
            aria-label="Fermer l'arrière-plan du menu"
            onClick={onCloseMobile}
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[2px] transition-opacity"
          />
          <aside
            aria-label="Menu pliable MahoubloEduc"
            className="relative z-10 flex h-full w-[300px] max-w-[90vw] flex-col border-r border-slate-200 bg-white shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src="/assets/aistudio/MAHOUBLO_NOUBI_SERVICES_20260928_130154_c4082867.jpg"
                  alt="Logo MahoubloEduc"
                  className="h-9 w-9 shrink-0 rounded-xl border border-slate-200 bg-white object-contain p-0.5"
                />
                <span className="font-display text-lg font-bold tracking-tight text-slate-900 truncate">
                  MahoubloEduc
                </span>
              </div>
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Fermer le menu"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderNavList(false)}
            {renderSidebarFooter(false)}
          </aside>
        </div>
      )}

      {/* Desktop Collapsible Left Sidebar */}
      <aside
        aria-label="Menu latéral pliable"
        className={`no-print hidden lg:flex lg:flex-col lg:shrink-0 border-r border-slate-200/80 bg-white/95 backdrop-blur-sm transition-[width] duration-200 ease-out ${
          desktopCollapsed ? 'lg:w-[76px]' : 'lg:w-[280px]'
        }`}
      >
        <div
          className={`flex items-center border-b border-slate-200 px-3.5 py-3.5 ${
            desktopCollapsed ? 'flex-col gap-2 justify-center' : 'justify-between'
          }`}
        >
          {desktopCollapsed ? (
            <img
              src="/assets/aistudio/MAHOUBLO_NOUBI_SERVICES_20260928_130154_c4082867.jpg"
              alt="Logo MahoubloEduc"
              className="h-9 w-9 shrink-0 rounded-xl border border-slate-200 bg-white object-contain p-0.5"
            />
          ) : (
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src="/assets/aistudio/MAHOUBLO_NOUBI_SERVICES_20260928_130154_c4082867.jpg"
                alt="Logo MahoubloEduc"
                className="h-9 w-9 shrink-0 rounded-xl border border-slate-200 bg-white object-contain p-0.5"
              />
              <span className="font-display text-lg font-bold tracking-tight text-slate-900 truncate">
                MahoubloEduc
              </span>
            </div>
          )}
          <button
            type="button"
            onClick={onToggleDesktopCollapse}
            aria-label={desktopCollapsed ? 'Déplier le menu' : 'Replier le menu'}
            aria-expanded={!desktopCollapsed}
            title={desktopCollapsed ? 'Déplier le menu' : 'Replier le menu'}
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            {desktopCollapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>

        {renderNavList(desktopCollapsed)}
        {renderSidebarFooter(desktopCollapsed)}
      </aside>
    </>
  );
};
