export function humanizeQueueState(state: string): string {
  switch (state) {
    case 'NORMAL':
      return 'Normal Flow';
    case 'SLOW':
      return 'Moving Slowly';
    case 'STOPPED':
      return 'Unexpected Stoppage';
    case 'PLANNED_RITUAL_PAUSE':
      return 'Scheduled Ritual Break';
    case 'SENSOR_FAILURE':
      return 'Manual Count Mode';
    default:
      return state;
  }
}

export function humanizeRecommendation(action: string): string {
  switch (action) {
    case 'CONTINUE':
      return 'Continue Normal Entry';
    case 'REDUCE':
      return 'Slow Entry Pace';
    case 'PAUSE':
      return 'Pause Outer Entry';
    case 'MANUAL_REVIEW':
      return 'Supervisor Check Needed';
    default:
      return action;
  }
}

export function humanizeTokenStatus(status: string): string {
  switch (status) {
    case 'REGISTERED':
      return 'Registered';
    case 'WAITING':
      return 'Waiting in Shaded Area';
    case 'REPORT_NOW':
      return 'Ready — Proceed to Gate';
    case 'VERIFIED':
      return 'QR Verified at Gate';
    case 'ADMITTED':
      return 'Admitted to Darshan Queue';
    case 'COMPLETED':
      return 'Darshan Completed';
    case 'CANCELLED':
      return 'Cancelled';
    case 'EXPIRED':
      return 'Expired';
    case 'MANUAL_REVIEW':
      return 'Supervisor Assistance Needed';
    default:
      return status;
  }
}

export function humanizeCategory(categoryId: string): string {
  if (categoryId === 'GENERAL') return 'General Darshan (Free)';
  if (categoryId === 'SPECIAL_50') return 'Special Entry (₹50 Category — Demo)';
  return categoryId;
}

export function humanizeRole(role: string): string {
  switch (role) {
    case 'TEMPLE_ADMIN':
    case 'ADMIN':
      return 'Temple Administrator';
    case 'REGISTRATION_CLERK':
      return 'Registration Counter Staff';
    case 'GATE_VERIFIER':
      return 'Darshan Gate Staff';
    case 'GIRIVALAM_OFFICER':
      return 'Girivalam Checkpoint Staff';
    case 'QUEUE_SUPERVISOR':
    case 'SUPERVISOR':
      return 'Queue Supervisor';
    case 'POLICE_SAFETY_OFFICER':
      return 'Police Safety Officer';
    case 'EMERGENCY_SUPERVISOR':
      return 'Emergency Supervisor';
    case 'GOV_REVIEWER':
      return 'Government Reviewer (Read-Only)';
    case 'OPERATOR':
      return 'Temple Operator';
    default:
      return role;
  }
}
