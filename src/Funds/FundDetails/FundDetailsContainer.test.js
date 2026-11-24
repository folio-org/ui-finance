import React from 'react';
import { render, screen } from '@folio/jest-config-stripes/testing-library/react';
import user from '@folio/jest-config-stripes/testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from 'react-query';

import {
  DetailsEditAction,
} from '../../common/DetailsActions';
import { FUNDS_ROUTE } from '../../common/const';
import { FundDetailsContainer } from './FundDetailsContainer';

jest.mock('./FundDetails', () => jest.fn().mockReturnValue('FundDetails'));
jest.mock('@folio/stripes-acq-components', () => ({
  ...jest.requireActual('@folio/stripes-acq-components'),
  useAcqRestrictions: jest.fn().mockReturnValue({ restrictions: {} }),
}));
jest.mock('@folio/stripes-components/lib/Commander', () => ({
  HasCommand: jest.fn(({ children }) => <div>{children}</div>),
  expandAllSections: jest.fn(),
  collapseAllSections: jest.fn(),
}));
jest.mock('../../common/DetailsActions', () => ({
  DetailsEditAction: jest.fn().mockReturnValue('DetailsEditAction'),
  DetailsRemoveAction: jest.fn().mockReturnValue('DetailsRemoveAction'),
}));

const queryClient = new QueryClient();

// eslint-disable-next-line react/prop-types
const wrapper = ({ children }) => (
  <MemoryRouter>
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  </MemoryRouter>
);

const historyMock = {
  push: jest.fn(),
  action: 'PUSH',
  block: jest.fn(),
  createHref: jest.fn(),
  go: jest.fn(),
  listen: jest.fn(),
};
const mutatorMock = {
  fund: {
    GET: jest.fn().mockReturnValue(Promise.resolve({ fund: { ledgerId: 'ledgerId', name: 'name', code: 'code' } })),
    DELETE: jest.fn(),
  },
  fundCurrentFY: {
    GET: jest.fn().mockReturnValue(Promise.resolve()),
  },
  currentBudget: {
    GET: jest.fn(),
  },
};
const defaultProps = {
  mutator: mutatorMock,
  match: { params: { id: 'fundId' }, path: 'path', url: 'url', search: 'search' },
  history: historyMock,
  location: { hash: 'hash', pathname: 'pathname' },
  stripes: { hasPerm: jest.fn(), hasInterface: jest.fn() },
};
const renderFundDetailsContainer = (props = defaultProps) => render(
  <FundDetailsContainer {...props} />,
  { wrapper },
);

describe('FundDetailsContainer', () => {
  beforeEach(() => {
    historyMock.push.mockClear();
  });

  it('should display FundDetails', async () => {
    renderFundDetailsContainer();

    await screen.findByText('FundDetails');

    expect(screen.getByText('FundDetails')).toBeDefined();
  });

  it('should navigate to edit', async () => {
    renderFundDetailsContainer();

    DetailsEditAction.mock.calls[0][0].onEdit();

    expect(historyMock.push).toHaveBeenCalled();
  });

  it('should go back to the funds list when the pane is closed', async () => {
    renderFundDetailsContainer();

    await screen.findByText('FundDetails');
    await user.click(screen.getByRole('button', { name: /close/i }));

    expect(historyMock.push.mock.calls[0][0].pathname).toBe(FUNDS_ROUTE);
  });

  it('should go to the given close path when the pane is closed', async () => {
    renderFundDetailsContainer({ ...defaultProps, closePath: '/finance/browse' });

    await screen.findByText('FundDetails');
    await user.click(screen.getByRole('button', { name: /close/i }));

    expect(historyMock.push.mock.calls[0][0].pathname).toBe('/finance/browse');
  });
});
