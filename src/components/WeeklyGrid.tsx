import React, { useEffect, useState } from 'react';
import axios from 'axios';

interface ScheduleData {
  ShiftCode: string;
  DayName: string;
  RejectionCount: number;
  TotalFBEUnits: number;
  RejPercent: string;
}

const WeeklyGrid: React.FC = () => {
  const shifts = ['A', 'B', 'C'];
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const displayDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  const [schedule, setSchedule] = useState<ScheduleData[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const startDate = '2025-07-01';
        const endDate = '2025-07-20';

        const res = await axios.get<ScheduleData[]>(
          `http://localhost:5000/api/dashboard/weekly-schedule?startDate=${startDate}&endDate=${endDate}`
        );
        setSchedule(res.data);
      } catch (error) {
        console.error('Error fetching weekly schedule:', error);
      }
    };

    fetchData();
  }, []);

  // Get rej% for a shift and day
  const getRejPercent = (shift: string, day: string): string => {
    const entry = schedule.find(
      (item) => item.ShiftCode === shift && item.DayName === day
    );
    return entry ? entry.RejPercent : '';
  };

  // Optional: Uncomment and use if you want to show totals per day
  // const getTotalRejPercentForDay = (day: string): string => {
  //   const entriesForDay = schedule.filter((item) => item.DayName === day);
  //   const totalUnits = entriesForDay.reduce((sum, item) => sum + item.TotalFBEUnits, 0);
  //   const totalRejections = entriesForDay.reduce((sum, item) => sum + (item.TotalFBEUnits * parseFloat(item.RejPercent) / 100), 0);
  //   if (totalUnits === 0) return '';
  //   const rejPercent = (totalRejections / totalUnits) * 100;
  //   return `${rejPercent.toFixed(2)}%`;
  // };

  return (
    <div className="bg-slate-800 p-4">
      <div className="overflow-x-auto">
        <table className="w-full border border-teal-600 rounded-lg overflow-hidden">
          <thead className="bg-teal-900">
            <tr>
              <th className="px-4 py-3 text-left text-white border-r border-teal-600">Shift</th>
              {displayDays.map((day) => (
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
                {days.map((day) => (
                  <td key={`${shift}-${day}`} className="px-4 py-3 text-center text-white border-r border-teal-700 last:border-r-0">
                    {getRejPercent(shift, day)}
                  </td>
                ))}
              </tr>
            ))}

            {/* Optional Total row */}
            {/* <tr className="bg-teal-800 font-semibold border-t-2 border-teal-400">
              <td className="px-4 py-3 text-white border-r border-teal-600">Total</td>
              {days.map((day) => (
                <td key={`total-${day}`} className="px-4 py-3 text-center text-white border-r border-teal-600 last:border-r-0">
                  {getTotalRejPercentForDay(day)}
                </td>
              ))}
            </tr> */}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default WeeklyGrid;
