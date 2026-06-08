export const editModalSectionKeys = {
  basic: 'basic',
  loan: 'loan',
  status: 'status'
};

export function buildEditModalSections(_options = {}) {
  return [
    {
      key: editModalSectionKeys.basic,
      title: 'Basic / Address',
      defaultOpen: true
    },
    {
      key: editModalSectionKeys.loan,
      title: 'Loan Details',
      defaultOpen: true
    },
    {
      key: editModalSectionKeys.status,
      title: 'Status / Remarks',
      defaultOpen: true
    }
  ];
}
