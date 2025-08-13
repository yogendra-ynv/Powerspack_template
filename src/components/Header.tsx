//Header.tsx

import React from 'react';
// import { Calendar } from 'lucide-react';


const Header: React.FC = () => {
  return (
    <div className="bg-slate-800 p-4 border-b border-slate-700">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <div className="bg-white px-4 py-2 rounded">
           
        <img src="src/public/images.png" className="w-full h-10 object-cover shadow-lg" />
          </div>
        </div>
        {/* <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <div className="relative">
              <input
                type="date"
                defaultValue="2022-06-06"
                className="bg-teal-900 text-white border border-teal-600 rounded px-3 py-2 focus:outline-none focus:border-teal-400"
              />
              <Calendar className="absolute right-2 top-2.5 w-4 h-4 text-teal-400 pointer-events-none" />
            </div>
            <div className="relative">
              <input
                type="date"
                defaultValue="2022-06-06"
                className="bg-teal-900 text-white border border-teal-600 rounded px-3 py-2 focus:outline-none focus:border-teal-400"
              />
              <Calendar className="absolute right-2 top-2.5 w-4 h-4 text-teal-400 pointer-events-none" />
            </div>
          </div>
        </div> */}
      </div>
    </div>
  );
};

export default Header;