import { MemoryRouter } from 'react-router-dom';

import { render, screen } from '@folio/jest-config-stripes/testing-library/react';
import userEvent from '@folio/jest-config-stripes/testing-library/user-event';

import HierarchyRow from './HierarchyRow';

const buildNode = (overrides = {}) => ({
  key: 'ledger-1',
  id: 'ledger-1',
  type: 'ledger',
  name: 'Main Library',
  code: 'MAIN-LIB',
  children: [],
  ...overrides,
});

const renderComponent = (props = {}, entry = '/finance/browse') => render(
  <MemoryRouter initialEntries={[entry]}>
    <HierarchyRow
      isExpanded={false}
      level={0}
      node={buildNode()}
      onToggle={jest.fn()}
      {...props}
    />
  </MemoryRouter>,
);

describe('HierarchyRow', () => {
  it('should show the record type, name with code and status', () => {
    renderComponent({ node: buildNode({ type: 'budget', code: undefined, name: 'FY24-BUDGET', status: 'Active' }) });

    expect(screen.getByText('ui-finance.browse.hierarchy.type.budget')).toBeInTheDocument();
    expect(screen.getByText('FY24-BUDGET')).toBeInTheDocument();
    expect(screen.getByText('ui-finance.budget.status.active')).toBeInTheDocument();
  });

  it.each([
    ['ledger', 'ui-finance.ledger.status.frozen'],
    ['group', 'ui-finance.groups.status.frozen'],
    ['fund', 'ui-finance.fund.status.frozen'],
    ['budget', 'ui-finance.budget.status.frozen'],
    ['expenseClass', 'ui-finance.budget.expenseClasses.status.Frozen'],
  ])('should translate the status of a %s', (type, messageId) => {
    renderComponent({ node: buildNode({ type, status: 'Frozen' }) });

    expect(screen.getByText(messageId)).toBeInTheDocument();
  });

  it('should show the code next to the name', () => {
    renderComponent();

    expect(screen.getByText('Main Library (MAIN-LIB)')).toBeInTheDocument();
  });

  it('should not show a status when the record has none', () => {
    renderComponent();

    expect(screen.queryByText(/status/)).not.toBeInTheDocument();
  });

  it('should show "Ungrouped" without a record type', () => {
    renderComponent({ node: buildNode({ type: 'group', code: undefined, name: '', isUngrouped: true }) });

    expect(screen.getByText('ui-finance.browse.hierarchy.ungrouped')).toBeInTheDocument();
    expect(screen.queryByText('ui-finance.browse.hierarchy.type.group')).not.toBeInTheDocument();
  });

  it('should not render a toggle for a row without children', () => {
    renderComponent();

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('should toggle the row by its key', async () => {
    const onToggle = jest.fn();

    renderComponent({ node: buildNode({ children: [buildNode({ key: 'child' })] }), onToggle });
    await userEvent.click(screen.getByRole('button'));

    expect(onToggle).toHaveBeenCalledWith('ledger-1');
  });

  it('should reflect the expanded state on the toggle', () => {
    renderComponent({ isExpanded: true, node: buildNode({ children: [buildNode({ key: 'child' })] }) });

    expect(screen.getByRole('button')).toHaveAttribute('aria-expanded', 'true');
  });

  describe('record links', () => {
    it.each([
      ['ledger', '/finance/browse/ledger/ledger-1/view'],
      ['group', '/finance/browse/group/ledger-1/view'],
      ['fund', '/finance/browse/fund/ledger-1/view'],
      ['budget', '/finance/browse/budget/ledger-1/view'],
    ])('should link a %s to its record view', (type, href) => {
      renderComponent({ node: buildNode({ type }) });

      expect(screen.getByRole('link', { name: 'Main Library (MAIN-LIB)' })).toHaveAttribute('href', href);
    });

    it('should keep the location search in the link', () => {
      renderComponent({}, '/finance/browse?fiscalYearId=fy-1');

      expect(screen.getByRole('link')).toHaveAttribute(
        'href',
        '/finance/browse/ledger/ledger-1/view?fiscalYearId=fy-1',
      );
    });

    it('should highlight the row whose record is open', () => {
      renderComponent({}, '/finance/browse/ledger/ledger-1/view');

      expect(screen.getByTestId('hierarchy-row-ledger')).toHaveClass('selected');
    });

    it('should not highlight the row when another record is open', () => {
      renderComponent({}, '/finance/browse/ledger/ledger-2/view');

      expect(screen.getByTestId('hierarchy-row-ledger')).not.toHaveClass('selected');
    });

    it('should not link an expense class', () => {
      renderComponent({ node: buildNode({ type: 'expenseClass' }) });

      expect(screen.queryByRole('link')).not.toBeInTheDocument();
    });

    it('should not link the ungrouped group', () => {
      renderComponent({ node: buildNode({ type: 'group', isUngrouped: true }) });

      expect(screen.queryByRole('link')).not.toBeInTheDocument();
    });
  });
});
