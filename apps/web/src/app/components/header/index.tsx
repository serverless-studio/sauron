import classNames from 'classnames';
import { Link, NavLink } from 'react-router-dom';

const ROUTES = {
  HOME: '/',
  SLACK_CHANNEL_OVERRIDES: '/slack-channel-overrides',
};

export const Header = () => {
  return (
    <header className="p-4">
      <nav className="container mx-auto flex justify-between items-center">
        <Link to={ROUTES.HOME} className="font-bold text-xl leading-[0.8]">
          <img
            src="/sauron-logo.png"
            alt="sauron-logo"
            className={classNames(
              'w-20 border-2 border-black border-width-5 rounded-md'
            )}
          />
        </Link>

        <div className="flex items-center gap-6">
          <NavLink
            to={ROUTES.HOME}
            end
            className={({ isActive }) =>
              classNames('text-sm transition-opacity hover:opacity-80', {
                'font-semibold underline underline-offset-4': isActive,
              })
            }
          >
            Error Suppressions
          </NavLink>
          <NavLink
            to={ROUTES.SLACK_CHANNEL_OVERRIDES}
            className={({ isActive }) =>
              classNames('text-sm transition-opacity hover:opacity-80', {
                'font-semibold underline underline-offset-4': isActive,
              })
            }
          >
            Channel Overrides
          </NavLink>
        </div>
      </nav>
    </header>
  );
};
