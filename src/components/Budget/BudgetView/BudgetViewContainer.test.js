import { MemoryRouter } from 'react-router';

import { render, screen } from '@folio/jest-config-stripes/testing-library/react';
import user from '@folio/jest-config-stripes/testing-library/user-event';
import { useOkapiKy } from '@folio/stripes/core';
import { BUDGETS_API, useShowCallout } from '@folio/stripes-acq-components';

import { BudgetViewContainer } from './BudgetViewContainer';

jest.mock('@folio/stripes-acq-components', () => ({
  ...jest.requireActual('@folio/stripes-acq-components'),
  useShowCallout: jest.fn(() => jest.fn()),
}));
jest.mock('./BudgetView', () => jest.fn().mockReturnValue('BudgetView'));
jest.mock('../../../Transactions/CreateTransaction', () => jest.fn().mockReturnValue('Create transaction'));

const budgetId = 'budgetId';
const mutatorMock = {
  budgetById: {
    GET: jest.fn().mockReturnValue(Promise.resolve({ id: budgetId, fundId: 'fundId' })),
    DELETE: jest.fn(() => Promise.resolve()),
  },
  expenseClassesTotals: {
    GET: jest.fn().mockReturnValue(Promise.resolve([])),
  },
  budgetFiscalYear: {
    GET: jest.fn().mockReturnValue(Promise.resolve({ id: 'fyId' })),
  },
};
const locationMock = { hash: 'hash', pathname: 'pathname', search: 'search' };
const historyMock = {
  push: jest.fn(),
  replace: jest.fn(),
  action: 'PUSH',
  block: jest.fn(),
  createHref: jest.fn(),
  go: jest.fn(),
  listen: jest.fn(),
  location: locationMock,
};
const defaultProps = {
  mutator: mutatorMock,
  match: { params: { budgetId }, path: 'path', url: 'url', search: 'search' },
  location: locationMock,
  history: historyMock,
  stripes: {},
};

const renderBudgetViewContainer = (props = defaultProps) => render(
  <BudgetViewContainer
    {...props}
  />,
  { wrapper: MemoryRouter },
);

const kyMock = {
  post: jest.fn(() => ({
    json: () => Promise.resolve(),
  })),
};
const showCalloutMock = jest.fn();

describe('BudgetViewContainer', () => {
  beforeEach(() => {
    showCalloutMock.mockClear();
    kyMock.post.mockClear();
    historyMock.push.mockClear();
    historyMock.replace.mockClear();
    useOkapiKy
      .mockClear()
      .mockReturnValue(kyMock);
    useShowCallout
      .mockClear()
      .mockReturnValue(showCalloutMock);
  });

  it('should display BudgetView', async () => {
    renderBudgetViewContainer();

    await screen.findByText('BudgetView');

    expect(screen.getByText('BudgetView')).toBeDefined();
  });

  it('should open Increase allocation modal', async () => {
    renderBudgetViewContainer();

    await screen.findByText('BudgetView');
    await user.click(screen.getByTestId('increase-allocation-button'));
    await screen.findByText('Create transaction');

    expect(screen.getByText('Create transaction')).toBeDefined();
  });

  it('should open Decrease allocation modal', async () => {
    renderBudgetViewContainer();

    await screen.findByText('BudgetView');
    await user.click(screen.getByTestId('decrease-allocation-button'));
    await screen.findByText('Create transaction');

    expect(screen.getByText('Create transaction')).toBeDefined();
  });

  it('should open Move allocation modal', async () => {
    renderBudgetViewContainer();

    await screen.findByText('BudgetView');
    await user.click(screen.getByTestId('move-allocation-button'));
    await screen.findByText('Create transaction');

    expect(screen.getByText('Create transaction')).toBeDefined();
  });

  describe('Recalculate budget totals', () => {
    it('should handle recalculate totals action', async () => {
      renderBudgetViewContainer();

      await screen.findByText('BudgetView');
      await user.click(screen.getByTestId('recalculate-budget-totals-button'));

      expect(kyMock.post).toHaveBeenCalledWith(`${BUDGETS_API}/${budgetId}/recalculate`);
    });

    it('should handle recalculate totals action error', async () => {
      const errorCode = 'someErrorCode';

      kyMock.post.mockImplementationOnce(() => ({
        json: jest.fn().mockRejectedValue({
          json: () => Promise.resolve({
            errors: [{ code: errorCode }],
          }),
        }),
      }));

      renderBudgetViewContainer();

      await screen.findByText('BudgetView');
      await user.click(screen.getByTestId('recalculate-budget-totals-button'));

      const messageId = showCalloutMock.mock.calls[0][0].message.props.id;

      expect(messageId).toEqual(`ui-finance.budget.actions.recalculateTotals.error.${errorCode}`);
    });
  });

  describe('Close budget view', () => {
    it('should go back to the fund view when the pane is closed', async () => {
      renderBudgetViewContainer();

      await screen.findByText('BudgetView');
      await user.click(screen.getByRole('button', { name: /close/i }));

      expect(historyMock.push).toHaveBeenCalledWith({ pathname: '/finance/fund/view/fundId', search: 'search' });
    });

    it('should go to the close path and call onClose when the pane is closed', async () => {
      const onClose = jest.fn();

      renderBudgetViewContainer({ ...defaultProps, closePath: '/finance/browse', onClose });

      await screen.findByText('BudgetView');
      await user.click(screen.getByRole('button', { name: /close/i }));

      expect(historyMock.push).toHaveBeenCalledWith({ pathname: '/finance/browse', search: 'search' });
      expect(onClose).toHaveBeenCalled();
    });
  });

  describe('Remove budget', () => {
    const removeBudget = async () => {
      await screen.findByText('BudgetView');
      await user.click(document.querySelector('[data-test-budget-remove-action]'));
      await user.click(await screen.findByText('ui-finance.actions.remove.confirm'));
    };

    it('should return to the fund view after the budget is removed', async () => {
      renderBudgetViewContainer();

      await removeBudget();

      expect(mutatorMock.budgetById.DELETE).toHaveBeenCalledWith({ id: budgetId }, { silent: true });
      expect(historyMock.replace).toHaveBeenCalledWith({ pathname: '/finance/fund/view/fundId', search: 'search' });
    });

    it('should go to the close path and call onClose when they are provided', async () => {
      const onClose = jest.fn();

      renderBudgetViewContainer({ ...defaultProps, closePath: '/finance/browse', onClose });

      await removeBudget();

      expect(historyMock.replace).toHaveBeenCalledWith({ pathname: '/finance/browse', search: 'search' });
      expect(onClose).toHaveBeenCalled();
    });
  });
});
