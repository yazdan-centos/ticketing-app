import React from 'react';

function DefaultIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-full w-full" aria-hidden="true">
      <path
        d="M4 13.5V19a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-5.5M4 13.5l2.5-7A1 1 0 0 1 7.44 6h9.12a1 1 0 0 1 .94.66l2.5 6.84M4 13.5h4.5a1 1 0 0 1 1 .8l.2 1a1 1 0 0 0 1 .8h2.6a1 1 0 0 0 1-.8l.2-1a1 1 0 0 1 1-.8H20"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * EmptyState - placeholder content for an empty list, table or search result.
 *
 * Props:
 * - icon: ReactNode (defaults to a simple inbox icon)
 * - title: string (required)
 * - description: string
 * - action: ReactNode - typically a <Button>, e.g. "Create your first project"
 * - className: additional classes
 *
 * Usage:
 *   <EmptyState
 *     title="No projects yet"
 *     description="Create a project to get started."
 *     action={<Button onClick={openCreateModal}>New project</Button>}
 *   />
 */
export default function EmptyState({ icon, title, description, action, className = '' }) {
  return (
    <div className={`flex flex-col items-center justify-center px-6 py-12 text-center ${className}`}>
      <div className="mb-4 h-12 w-12 text-slate-400">{icon || <DefaultIcon />}</div>
      <h3 className="text-base font-semibold text-slate-900">{title}</h3>
      {description && <p className="mt-1.5 max-w-sm text-sm text-slate-500">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
