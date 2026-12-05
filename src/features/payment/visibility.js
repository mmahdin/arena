// Welcome allowances are server-owned, never a self-service purchase.
export const purchasablePlans = (plans) => (plans ?? []).filter((plan) => !plan.welcome);

export const showAllowance = (data) => Boolean(
  data?.planAccessEnforced || data?.remainingMessages > 0 || data?.allowances?.items?.length
);

export const paymentAvailable = (data) => Boolean(
  data?.offer || data?.items?.length || purchasablePlans(data?.plans).length || showAllowance(data)
);
