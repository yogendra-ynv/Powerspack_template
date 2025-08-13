import React from 'react';
import { Search } from 'lucide-react';

interface FilterBarProps {
  filters: {
    day: string;
    shift: string;
    customer: string;
    erpCode: string;
    reason: string;
    toolNo: string;
    line: string;
  };
  setFilters: React.Dispatch<React.SetStateAction<any>>;
}

const FilterBar: React.FC<FilterBarProps> = ({ filters, setFilters }) => {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFilters((prev: any) => ({ ...prev, [name]: value }));
  };


  const resetFilters = () => {
    setFilters({
      day: '',
      shift: '',
      customer: '',
      erpCode: '',
      reason: '',
      toolNo: '',
      line: '',
    });
  };


  return (
    <div className="bg-slate-800 p-4 space-y-4">
      {/* First Row of Filters */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <label className="block text-green-400 text-sm font-medium mb-1">LINE</label>
          <select name="line" value={filters.line} onChange={handleChange} className="w-full bg-teal-900 text-white border border-teal-600 rounded px-3 py-2">
            <option value="">All</option>
            <option>L1</option>
            <option>L2</option>
            <option>L3</option>
            <option>L4</option>
          </select>
        </div>
        

        <div>
          <label className="block text-green-400 text-sm font-medium mb-1">REASON</label>
          <select name="reason" value={filters.reason} onChange={handleChange} className="w-full bg-teal-900 text-white border border-teal-600 rounded px-3 py-2">
            <option value="">All</option>
            <option>Multiple Selections</option>
            <option>Machine Stop</option>
            <option>Material Issue</option>
            <option>Quality Issue</option>
            <option>AIR VOID</option>
          </select>
        </div>

        <div>
          <label className="block text-green-400 text-sm font-medium mb-1">Day</label>
          <select name="day" value={filters.day} onChange={handleChange} className="w-full bg-teal-900 text-white border border-teal-600 rounded px-3 py-2">
            <option value="">All</option>
            <option>Monday</option>
            <option>Tuesday</option>
            <option>Wednesday</option>
            <option>Thursday</option>
            <option>Friday</option>
            <option>Saturday</option>
            <option>Sunday</option>
          </select>
        </div>
         <div>
            <label className="block text-green-400 text-sm font-medium mb-1">SHIFT</label>
            <select name="shift" value={filters.shift} onChange={handleChange} className="w-full bg-teal-900 text-white border border-teal-600 rounded px-3 py-2 pr-12">
              <option value="">All</option>
              <option>A</option>
              <option>B</option>
              <option>C</option>
            </select>
          </div>
        <div>

        {/* Second Row of Filters */}
        {/* <div className="grid grid-cols-1 md:grid-cols-3 gap-4"> */}
         

          <label className="block text-green-400 text-sm font-medium mb-1">CUSTOMER</label>
          <div className="relative">
            <input
              type="text"
              name="customer"
              value={filters.customer}
              onChange={handleChange}
              className="w-full bg-teal-900 text-white border border-teal-600 rounded px-3 py-2 pr-10"
            />
            <Search className="absolute right-3 top-2.5 w-4 h-4 text-teal-400" />
          </div>
        </div>

          <div>
            <label className="block text-green-400 text-sm font-medium mb-1">ERP CODE</label>
            <div className="relative">
              <input
                type="text"
                name="erpCode"
                value={filters.erpCode}
                onChange={handleChange}
                className="w-full bg-teal-900 text-white border border-teal-600 rounded px-3 py-2 pr-10"
              />
              <Search className="absolute right-3 top-2.5 w-4 h-4 text-teal-400" />
            </div>
          </div>
        



        <div>
          <label className="block text-green-400 text-sm font-medium mb-1">TOOL NO.</label>
          <div className="relative">
            <input
              type="text"
              name="toolNo"
              value={filters.toolNo}
              onChange={handleChange}
              className="w-full bg-teal-900 text-white border border-teal-600 rounded px-3 py-2 pr-10"
            />
            <Search className="absolute right-3 top-2.5 w-4 h-4 text-teal-400" />
          </div>
        </div>
         {/* Reset Button */}
      <div className="flex justify-end">
        <button
          onClick={resetFilters}
          className="w-full mt-4 bg-gray-600 hover:bg-red-500 text-white font-semibold py-2 px-4 rounded"
        >
          Reset
        </button>
      </div>
      </div>
    </div>
    // </div>
  );
};

export default FilterBar;









