import React, { useEffect, useState } from 'react';
import { Search } from 'lucide-react';

interface FilterBarProps {
  filters: {
    day: string;
    shift: string;
    customer: string;
    erpCode: string;
    reason: string;
    toolNo: string;
    line: string; // maps to MachineCode
  };
  setFilters: React.Dispatch<React.SetStateAction<any>>;
}

type ShiftOpt = { ShiftCode: string };
type MachineOpt = { MachineCode: string };
type CustomerOpt = { CustomerName: string };
type ErpOpt = { ERPCode: string };
type ReasonOpt = { ReasonCode: string; Description: string };
type DayOpt = { DayName: string };
type ToolNoOpt = { ToolNo: string };

const FilterBar: React.FC<FilterBarProps> = ({ filters, setFilters }) => {
  const [loading, setLoading] = useState(false);
  const [opts, setOpts] = useState<{
    shifts: ShiftOpt[];
    machines: MachineOpt[];
    customers: CustomerOpt[];
    erpCodes: ErpOpt[];
    reasons: ReasonOpt[];
    days: DayOpt[];
    toolNos: ToolNoOpt[];
  }>({
    shifts: [],
    machines: [],
    customers: [],
    erpCodes: [],
    reasons: [],
    days: [],
    toolNos: [],
  });

  useEffect(() => {
    const fetchOptions = async () => {
      try {
        setLoading(true);
        const res = await fetch('http://localhost:5000/api/dashboard/filter-options');
        const data = await res.json();
        setOpts({
          shifts: data.shifts || [],
          machines: data.machines || [],
          customers: data.customers || [],
          erpCodes: data.erpCodes || [],
          reasons: data.reasons || [],
          days: data.days || [],
          toolNos: data.toolNos || [],
        });
      } catch (e) {
        console.error('Failed to load filter options', e);
        setOpts({ shifts: [], machines: [], customers: [], erpCodes: [], reasons: [], days: [], toolNos: [] });
      } finally {
        setLoading(false);
      }
    };
    fetchOptions();
  }, []);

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
      <div className="text-teal-300 text-sm">{loading ? 'Loading filter options…' : null}</div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* LINE / MachineCode */}
        <div>
          <label className="block text-green-400 text-sm font-medium mb-1">LINE</label>
          <select
            name="line"
            value={filters.line}
            onChange={handleChange}
            className="w-full bg-teal-900 text-white border border-teal-600 rounded px-3 py-2"
          >
            <option value="">All</option>
            {opts.machines.map(m => (
              <option key={m.MachineCode} value={m.MachineCode}>{m.MachineCode}</option>
            ))}
          </select>
        </div>

        {/* REASON */}
        <div>
          <label className="block text-green-400 text-sm font-medium mb-1">REASON</label>
          <select
            name="reason"
            value={filters.reason}
            onChange={handleChange}
            className="w-full bg-teal-900 text-white border border-teal-600 rounded px-3 py-2"
          >
            <option value="">All</option>
            {opts.reasons.map(r => (
              <option key={r.ReasonCode} value={r.Description}>{r.Description}</option>
            ))}
          </select>
        </div>

        {/* DAY */}
        <div>
          <label className="block text-green-400 text-sm font-medium mb-1">Day</label>
          <select
            name="day"
            value={filters.day}
            onChange={handleChange}
            className="w-full bg-teal-900 text-white border border-teal-600 rounded px-3 py-2"
          >
            <option value="">All</option>
            {opts.days.map(d => (
              <option key={d.DayName} value={d.DayName}>{d.DayName}</option>
            ))}
          </select>
        </div>

        {/* SHIFT */}
        <div>
          <label className="block text-green-400 text-sm font-medium mb-1">SHIFT</label>
          <select
            name="shift"
            value={filters.shift}
            onChange={handleChange}
            className="w-full bg-teal-900 text-white border border-teal-600 rounded px-3 py-2"
          >
            <option value="">All</option>
            {opts.shifts.map(s => (
              <option key={s.ShiftCode} value={s.ShiftCode}>{s.ShiftCode}</option>
            ))}
          </select>
        </div>

        {/* CUSTOMER (with datalist suggestions) */}
        <div>
          <label className="block text-green-400 text-sm font-medium mb-1">CUSTOMER</label>
          <div className="relative">
            <input
              type="text"
              name="customer"
              value={filters.customer}
              onChange={handleChange}
              list="customers-list"
              className="w-full bg-teal-900 text-white border border-teal-600 rounded px-3 py-2 pr-10"
            />
            <Search className="absolute right-3 top-2.5 w-4 h-4 text-teal-400" />
            <datalist id="customers-list">
              {opts.customers.map(c => (
                <option key={c.CustomerName} value={c.CustomerName} />
              ))}
            </datalist>
          </div>
        </div>

        {/* ERP CODE (with datalist) */}
        <div>
          <label className="block text-green-400 text-sm font-medium mb-1">ERP CODE</label>
          <div className="relative">
            <input
              type="text"
              name="erpCode"
              value={filters.erpCode}
              onChange={handleChange}
              list="erp-list"
              className="w-full bg-teal-900 text-white border border-teal-600 rounded px-3 py-2 pr-10"
            />
            <Search className="absolute right-3 top-2.5 w-4 h-4 text-teal-400" />
            <datalist id="erp-list">
              {opts.erpCodes.map(e => (
                <option key={e.ERPCode} value={e.ERPCode} />
              ))}
            </datalist>
          </div>
        </div>

        {/* TOOL NO. (with datalist) */}
        <div>
          <label className="block text-green-400 text-sm font-medium mb-1">MoldNumber</label>
          <div className="relative">
            <input
              type="text"
              name="toolNo"
              value={filters.toolNo}
              onChange={handleChange}
              list="toolno-list"
              className="w-full bg-teal-900 text-white border border-teal-600 rounded px-3 py-2 pr-10"
            />
            <Search className="absolute right-3 top-2.5 w-4 h-4 text-teal-400" />
            <datalist id="toolno-list">
              {opts.toolNos.map(t => (
                <option key={t.ToolNo} value={t.ToolNo} />
              ))}
            </datalist>
          </div>
        </div>

        {/* Reset */}
        <div className="flex items-end">
          <button
            onClick={resetFilters}
            className="w-full bg-gray-600 hover:bg-red-500 text-white font-semibold py-2 px-4 rounded"
          >
            Reset
          </button>
        </div>
      </div>
    </div>
  );
};

export default FilterBar;
