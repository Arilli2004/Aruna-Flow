import { describe, it, expect } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { LanguageProvider } from '../context/LanguageContext';
import { AppRoutes } from '../App';

function renderAt(route: string) {
  return render(
    <AuthProvider>
      <LanguageProvider>
        <MemoryRouter initialEntries={[route]}>
          <AppRoutes />
        </MemoryRouter>
      </LanguageProvider>
    </AuthProvider>
  );
}

describe('ARUNA FLOW Public Presentation Website', () => {
  it('renders homepage with required hero title, CTAs, and non-official disclaimer', () => {
    renderAt('/');
    expect(screen.getByRole('heading', { level: 1, name: /Safer Darshan\. Smarter Crowd Flow\./i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Explore the Platform/i })).toHaveAttribute('href', '/innovation');
    expect(screen.getByRole('link', { name: /View Live Demonstration/i })).toHaveAttribute('href', '/how-it-works');
    expect(
      screen.getAllByText(/Independent innovation prototype proposed for evaluation by the relevant authorities/i).length
    ).toBeGreaterThan(0);
  });

  it('switches between English and Tamil typography cleanly', async () => {
    const user = userEvent.setup();
    renderAt('/');

    const langBtn = screen.getByRole('button', { name: /Switch interface language to Tamil/i });
    await user.click(langBtn);

    expect(document.documentElement.lang).toBe('ta');
    expect(screen.getByRole('heading', { level: 1, name: /பாதுகாப்பான தரிசனம்/i })).toBeInTheDocument();
  });

  it('allows interactive zone exploration on /problem', async () => {
    const user = userEvent.setup();
    renderAt('/problem');

    expect(screen.getByText(/Z4 — Sanctum Approach/i)).toBeInTheDocument();
    await user.click(screen.getByRole('tab', { name: /Zone Z1/i }));
    expect(screen.getByText(/Z1 — Outer Queue/i)).toBeInTheDocument();
  });

  it('allows interactive scenario and stage stepping on /how-it-works', async () => {
    const user = userEvent.setup();
    renderAt('/how-it-works');

    await user.click(screen.getByRole('radio', { name: /Planned Ritual Pause/i }));
    expect(screen.getByText('PLANNED RITUAL PAUSE')).toBeInTheDocument();
    expect(screen.getByText(/0 per min \(Ritual Schedule\)/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Next Stage/i }));
    expect(screen.getByText(/STAGE_02/i)).toBeInTheDocument();
  });

  it('filters verified research sources on /research', async () => {
    const user = userEvent.setup();
    renderAt('/research');

    expect(screen.getByText(/SRC-01/i)).toBeInTheDocument();
    expect(screen.getByText(/SRC-03/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Research & Engineering Standards/i }));
    expect(screen.queryByText(/SRC-01/i)).not.toBeInTheDocument();
    expect(screen.getByText(/SRC-03/i)).toBeInTheDocument();
  });

  it('triggers print dialog on /proposal', async () => {
    const user = userEvent.setup();
    renderAt('/proposal');

    await user.click(screen.getByRole('button', { name: /Print \/ Save as PDF/i }));
    expect(window.print).toHaveBeenCalled();
  });

  it('renders all remaining public routes cleanly', () => {
    for (const route of ['/innovation', '/technology', '/safety', '/roadmap', '/contact']) {
      const { unmount } = renderAt(route);
      expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument();
      unmount();
    }
  });

  it('generates local evaluation summary on /contact and navigates across workspace switcher', async () => {
    const user = userEvent.setup();
    renderAt('/contact');

    const workspaceNav = screen.getByRole('navigation', { name: /Primary workspaces/i });
    expect(within(workspaceNav).getByRole('link', { name: /Control Room/i })).toBeInTheDocument();
    expect(within(workspaceNav).getByRole('link', { name: /Devotee Services/i })).toBeInTheDocument();
    expect(within(workspaceNav).getByRole('link', { name: /Crowd Planner/i })).toBeInTheDocument();

    await user.type(screen.getByLabelText(/Reviewer Department/i), 'HR&CE Tiruvannamalai');
    await user.click(screen.getByRole('button', { name: /Generate Local Evaluation Summary/i }));
    expect(screen.getByRole('status')).toHaveTextContent(/HR&CE Tiruvannamalai/i);
  });

  it('renders 404 route cleanly for unknown paths', () => {
    renderAt('/nonexistent-page');
    expect(screen.getByRole('heading', { level: 1, name: /Requested Route Not Found/i })).toBeInTheDocument();
  });
});
