import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter } from 'react-router';
import { App } from '../App';

/** Renders the whole admin at `path` with an in-memory router. */
export function renderApp(path = '/') {
  let router: ReturnType<typeof createMemoryRouter> | undefined;
  const user = userEvent.setup();
  const view = render(
    <App
      createRouter={(routes) => {
        router = createMemoryRouter(routes, { initialEntries: [path] });
        return router;
      }}
    />,
  );
  return { ...view, user, location: () => router!.state.location };
}
