//WeeklyGrid.tsx

import React from 'react';

const WeeklyGrid: React.FC = () => {
  const shifts = ['A', 'B', 'C'];
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  return (
    <div className="bg-slate-800 p-4">
      <div className="overflow-x-auto">
        <table className="w-full border border-teal-600 rounded-lg overflow-hidden">
          <thead className="bg-teal-900">
            <tr>
              <th className="px-4 py-3 text-left text-white border-r border-teal-600">Shift</th>
              {days.map((day) => (
                <th key={day} className="px-4 py-3 text-center text-white border-r border-teal-600 last:border-r-0">
                  {day}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {shifts.map((shift, shiftIndex) => (
              <tr key={shift} className={`${shiftIndex % 2 === 0 ? 'bg-teal-950' : 'bg-teal-900'} hover:bg-teal-800 transition-colors`}>
                <td className="px-4 py-3 text-white font-medium border-r border-teal-700">{shift}</td>
                {days.map((day, dayIndex) => (
                  <td key={`${shift}-${day}`} className="px-4 py-3 text-center text-white border-r border-teal-700 last:border-r-0">
                    {shiftIndex === 0 && dayIndex === 0 ? 'REJ%' : ''}
                    {shiftIndex === 1 && dayIndex === 0 ? 'REJ%' : ''}
                    {shiftIndex === 2 && dayIndex === 0 ? 'REJ%' : ''}
                  </td>
                ))}
              </tr>
            ))}
            <tr className="bg-teal-800 font-semibold border-t-2 border-teal-400">
              <td className="px-4 py-3 text-white border-r border-teal-600">Total</td>
              {days.map((day) => (
                <td key={`total-${day}`} className="px-4 py-3 text-center text-white border-r border-teal-600 last:border-r-0">
                  {day === 'Mon' ? 'REJ%' : ''}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default WeeklyGrid;