import { useEffect, useRef, useState } from 'react';
import Icon from './ui/Icon.jsx';
import { initials } from '../utils/display.js';
const adminItems = [
  { label: 'Dashboard', path: '/admin/dashboard', icon: 'grid' },
  { label: 'Customers', path: '/admin/customers', icon: 'users' },
  { label: 'Loans', path: '/admin/loans', icon: 'file' },
  { label: 'Payments', path: '/admin/payments', icon: 'wallet' },
  { label: 'Reports', path: '/admin/reports', icon: 'file' },
  { label: 'Audit History', path: '/admin/audit', icon: 'shield' },
];
const customerItems = [
  {
    label: 'Customer Dashboard',
    caption: 'Overview',
    path: '/customer/dashboard',
    icon: 'grid',
  },
  { label: 'My Applications', path: '/customer/my-applications', icon: 'file' },
  { label: 'My Payments', path: '/customer/payments', icon: 'wallet' },
  { label: 'Apply for Loan', path: '/customer/apply-loan', icon: 'plus' },
  { label: 'Account Settings', path: '/customer/settings', icon: 'users' },
];
export default function AppShell({
  customer = false,
  activePage,
  children,
  currentUser,
  onLogout,
  onNavigate,
}) {
  const [open, setOpen] = useState(false);
  const sidebar = useRef(null),
    trigger = useRef(null);
  const items = customer ? customerItems : adminItems;
  const name = currentUser?.fullName || currentUser?.username || 'Your account';
  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    sidebar.current?.querySelector('.sidebar-close')?.focus();
    const keys = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
        trigger.current?.focus();
      }
      if (event.key !== 'Tab') return;
      const buttons = sidebar.current?.querySelectorAll('button');
      if (!buttons?.length) return;
      const first = buttons[0],
        last = buttons[buttons.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    const resize = () => {
      if (window.innerWidth >= 1024) setOpen(false);
    };
    document.addEventListener('keydown', keys);
    window.addEventListener('resize', resize);
    return () => {
      document.removeEventListener('keydown', keys);
      window.removeEventListener('resize', resize);
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);
  const navigate = (path) => {
    onNavigate(path);
    setOpen(false);
    if (open) trigger.current?.focus();
  };
  return (
    <div className={'app-shell' + (customer ? ' customer-shell' : '')}>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      {open && (
        <button
          className="navigation-scrim"
          tabIndex={-1}
          aria-label="Dismiss navigation"
          onClick={() => {
            setOpen(false);
            trigger.current?.focus();
          }}
        />
      )}
      <aside
        ref={sidebar}
        id="workspace-navigation"
        className={'sidebar' + (open ? ' is-open' : '')}
        aria-label={customer ? 'Customer navigation' : 'Admin navigation'}
        role={open ? 'dialog' : undefined}
        aria-modal={open ? true : undefined}
      >
        <div className="sidebar-brand">
          <span className="brand-icon">
            <Icon name="bank" size={24} />
          </span>
          <div>
            <strong>Loan Manager</strong>
            <small>
              {customer ? 'Your personal loan space' : 'Lending workspace'}
            </small>
          </div>
          <button
            className="icon-button sidebar-close"
            aria-label="Close navigation"
            onClick={() => {
              setOpen(false);
              trigger.current?.focus();
            }}
          >
            <Icon name="close" />
          </button>
        </div>
        <p className="nav-section-label">
          {customer ? 'Customer portal' : 'Administration'}
        </p>
        <nav className="sidebar-menu" aria-label="Main navigation">
          {items.map((item) => (
            <button
              key={item.path}
              type="button"
              className={
                'sidebar-link' + (activePage === item.label ? ' active' : '')
              }
              aria-current={activePage === item.label ? 'page' : undefined}
              aria-label={item.label}
              onClick={() => navigate(item.path)}
            >
              <Icon name={item.icon} />
              <span>{item.caption || item.label}</span>
              {activePage === item.label && <span className="nav-active-dot" />}
            </button>
          ))}
        </nav>
        <div className="sidebar-note">
          <span className="sidebar-note-icon">
            <Icon name={customer ? 'shield' : 'bank'} />
          </span>
          <strong>
            {customer
              ? 'Your next step, made clear.'
              : 'A simpler lending workflow.'}
          </strong>
          <p>
            {customer
              ? 'Apply, follow your review, and keep track of your applications.'
              : 'Manage customers, review applications, and record payments.'}
          </p>
        </div>
        <div className="sidebar-account">
          <span className="avatar">{initials(name)}</span>
          <div>
            <strong>{name}</strong>
            <small>{customer ? 'Customer account' : 'Administrator'}</small>
          </div>
        </div>
      </aside>
      <div className="main-content">
        <header className="app-navbar">
          <div className="navbar-location">
            <button
              ref={trigger}
              className="icon-button menu-toggle"
              aria-label="Open navigation"
              aria-expanded={open}
              aria-controls="workspace-navigation"
              onClick={() => setOpen(true)}
            >
              <Icon name="menu" />
            </button>
            <span className="navbar-workspace">
              {customer ? 'Customer portal' : 'Workspace'}
            </span>
            <Icon name="chevron" size={14} />
            <strong>
              {activePage === 'Customer Dashboard' ? 'Overview' : activePage}
            </strong>
          </div>
          <div className="navbar-account">
            <span
              className={'portal-label' + (customer ? ' customer-label' : '')}
            >
              {customer ? 'Customer' : 'Admin'}
            </span>
            <button
              className="btn btn-sm btn-outline-secondary logout-button"
              onClick={onLogout}
            >
              <Icon name="logout" size={16} />
              <span>Logout</span>
            </button>
          </div>
        </header>
        <main id="main-content" className="content-area" tabIndex={-1}>
          {children}
          <footer className="workspace-footer">
            <span>Loan Management System</span>
            <span>
              Group 6 / {customer ? 'Customer portal' : 'Admin workspace'}
            </span>
          </footer>
        </main>
      </div>
    </div>
  );
}
