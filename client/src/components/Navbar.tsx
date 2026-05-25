import { Link, useLocation } from 'react-router-dom';

export default function Navbar() {
  const location = useLocation();
  
  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path);
  
  return (
    <nav className="bg-primary text-white shadow-lg no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <Link to="/" className="flex items-center space-x-2">
            <span className="text-2xl">📜</span>
            <span className="font-bold text-xl font-serif">合同模板助手</span>
          </Link>
          
          <div className="flex space-x-2">
            <Link
              to="/"
              className={`px-4 py-2 rounded-lg transition-all duration-200 ${
                isActive('/') && !isActive('/history') && !isActive('/share') && !isActive('/collaboration') && !isActive('/reminders')
                  ? 'bg-secondary text-primary font-medium'
                  : 'hover:bg-white/10'
              }`}
            >
              模板列表
            </Link>
            <Link
              to="/history"
              className={`px-4 py-2 rounded-lg transition-all duration-200 ${
                isActive('/history')
                  ? 'bg-secondary text-primary font-medium'
                  : 'hover:bg-white/10'
              }`}
            >
              历史记录
            </Link>
            <Link
              to="/reminders"
              className={`px-4 py-2 rounded-lg transition-all duration-200 ${
                isActive('/reminders')
                  ? 'bg-secondary text-primary font-medium'
                  : 'hover:bg-white/10'
              }`}
            >
              到期提醒
            </Link>
          </div>
        </div>
      </div>
    </nav>
  );
}
