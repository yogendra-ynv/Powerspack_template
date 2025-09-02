import React, { useEffect, useMemo, useState } from 'react';
import * as XLSX from 'xlsx';

interface ProductionRow {
  lineHour: number | string;
  fbe: number;
  rej: number;
  rejFbe: number;
  rejPercent: string;
}

interface CustomerRow {
  Customer: string;
  Category: string;
  ToolNo: string;
  ERPCode: string;
  RejPCS: number;
  RDescr: string;
  Cost: number;
  MachineCode?: string;
  dayName?: string;
  shiftCode?: string;
  rejCost?: number;
}

interface DataTableProps {
  filters: {
    day: string;
    shift: string;
    customer: string;
    erpCode: string;
    reason: string;
    toolNo: string;
    line: string;
  };
}

const buildQS = (params: Record<string, string | number | null | undefined>) =>
  Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
    .join('&');

const DataTable: React.FC<DataTableProps> = ({ filters }) => {
  const [productionData, setProductionData] = useState<ProductionRow[]>([]);
  const [productionTotal, setProductionTotal] = useState<ProductionRow>({
    lineHour: 'Total',
    fbe: 0,
    rej: 0,
    rejFbe: 0,
    rejPercent: '',
  });

  const [customerData, setCustomerData] = useState<CustomerRow[]>([]);
  const [customerTotal, setCustomerTotal] = useState<CustomerRow>({
    Customer: '',
    Category: '',
    ToolNo: '',
    ERPCode: '',
    RejPCS: 0,
    RDescr: '',
    Cost: 0,
  });

  const [startDate, setStartDate] = useState('2025-08-01');
  const [endDate, setEndDate] = useState('2025-08-31');

  // Production metrics — uses SP-supported filters
  useEffect(() => {
    const fetchProductionData = async () => {
      try {
        const qs = buildQS({
          startDate,
          endDate,
          erpCode: filters.erpCode || undefined,            // @ERPCode
          customerName: filters.customer || undefined,      // @CustomerName
          MoldNumber: filters.toolNo || undefined,  // @MoldNumber
           shiftCode: (filters.shift || '').trim() || undefined, // @ShiftCode (NVARCHAR(1))
        });

        const res = await fetch(
          `http://localhost:5000/api/dashboard/production-metrics?${qs}`
        );
        const resData = await res.json();

        const formatted: ProductionRow[] = resData.data.map((item: any) => ({
          lineHour: item.LineHour,
          fbe: item.FBE,
          rej: item.Rej,
          rejFbe: item.RejFBE,
          rejPercent: item.RejPercent,
        }));

        setProductionData(formatted);
        setProductionTotal({
          lineHour: resData.totals.LineHour,
          fbe: resData.totals.FBE,
          rej: resData.totals.Rej,
          rejFbe: resData.totals.RejFBE,
          rejPercent: resData.totals.RejPercent,
        });
      } catch (err) {
        console.error('Error fetching production data:', err);
        setProductionData([]);
      }
    };

    fetchProductionData();
  }, [startDate, endDate, filters.erpCode, filters.customer, filters.toolNo, filters.shift, filters.line, filters.day]);

  // Customer details — uses server-backed filters (shift/line/erpCode)
  useEffect(() => {
    const fetchCustomerData = async () => {
      try {
        const qs = buildQS({
          startDate,
          endDate,
          shiftCode: filters.shift || undefined,   // server supports
          machineCode: filters.line || undefined,  // server supports
          erpCode: filters.erpCode || undefined,   // server supports
           
        });

        const res = await fetch(
          `http://localhost:5000/api/dashboard/customer-details?${qs}`
        );
        const resData = await res.json();

        setCustomerData(resData.data);
        setCustomerTotal(resData.totals);
      } catch (err) {
        console.error('Error fetching customer data:', err);
        setCustomerData([]);
        setCustomerTotal({
          Customer: '',
          Category: '',
          ToolNo: '',
          ERPCode: '',
          RejPCS: 0,
          RDescr: '',
          Cost: 0,
          MachineCode: '',
          dayName: '',
          shiftCode: '',
        });
      }
    };

    fetchCustomerData();
  }, [startDate, endDate, filters.shift, filters.line, filters.erpCode, filters.toolNo, filters.customer, filters.reason, filters.day]);

  // 🔍 Client-side filters for customer data
  const filteredCustomerData = useMemo(() => {
    return customerData.filter((row) => {
      return (
        (!filters.customer || row.Customer?.toLowerCase().includes(filters.customer.toLowerCase())) &&
        (!filters.erpCode || row.ERPCode?.toLowerCase().includes(filters.erpCode.toLowerCase())) &&
        (!filters.reason || row.RDescr?.toLowerCase().includes(filters.reason.toLowerCase())) &&
        (!filters.toolNo || row.ToolNo?.toLowerCase().includes(filters.toolNo.toLowerCase())) &&
        (!filters.day || row.dayName?.toLowerCase() === filters.day.toLowerCase()) &&
        (!filters.shift || row.shiftCode?.toLowerCase().includes(filters.shift.toLowerCase())) &&
        (!filters.line || row.MachineCode?.toLowerCase().includes(filters.line.toLowerCase()))
      );
    });
  }, [customerData, filters]);

  // Remove duplicates by ToolNo + Category + Reason
  const uniqueCustomerData = useMemo(() => {
    const seen = new Set<string>();
    const uniqueRows: CustomerRow[] = [];

    for (const row of filteredCustomerData) {
      const key = `${row.ToolNo}-${row.Category}-${row.RDescr}`;
      if (!seen.has(key)) {
        seen.add(key);
        uniqueRows.push(row);
      }
    }

    return uniqueRows;
  }, [filteredCustomerData]);

  // Calculate rejCost for each unique row
  const dataWithRejCost = useMemo(() => {
    return uniqueCustomerData.map(row => ({
      ...row,
      rejCost: row.RejPCS * row.Cost,
    }));
  }, [uniqueCustomerData]);

  const totalFilteredRejPCS = useMemo(() => {
    return dataWithRejCost.reduce((sum, row) => sum + row.RejPCS, 0);
  }, [dataWithRejCost]);

  const FilteredRejCost = useMemo(() => {
    return dataWithRejCost.reduce((sum, row) => sum + (row.rejCost || 0), 0);
  }, [dataWithRejCost]);

  const downloadExcel = () => {
    const prodSheet = XLSX.utils.json_to_sheet(productionData);
    const custSheet = XLSX.utils.json_to_sheet(dataWithRejCost);

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, prodSheet, 'Production Metrics');
    XLSX.utils.book_append_sheet(wb, custSheet, 'Customer Details');

    XLSX.writeFile(wb, 'Production_Customer_Data.xlsx');
  };

  return (
    <div className="bg-slate-800 p-4">
      {/* Date selectors */}
      <div className="mb-4 flex gap-4">
        <div>
          <label className="text-white mr-2">Start Date:</label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="p-1 rounded"
          />
        </div>
        <div>
          <label className="text-white mr-2">End Date:</label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="p-1 rounded"
          />
        </div>
        <div className="flex items-end ml-auto">
          <button
            onClick={downloadExcel}
            className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded"
          >
            Download Excel
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Production Metrics Table */}
        <div className="overflow-x-auto">
          <table className="w-full border border-teal-600 rounded-lg overflow-hidden">
            <thead className="bg-teal-700">
              <tr>
                <th className="px-3 py-2 text-left text-white border-r border-teal-600">Hour</th>
                <th className="px-3 py-2 text-left text-white border-r border-teal-600">FBE</th>
                <th className="px-3 py-2 text-left text-white border-r border-teal-600">Rej</th>
                <th className="px-3 py-2 text-left text-white border-r border-teal-600">Rej .FBE</th>
                <th className="px-3 py-2 text-left text-white">Rej%</th>
              </tr>
            </thead>
            <tbody>
              {productionData.map((row, index) => (
                <tr
                  key={index}
                  className={`${index % 2 === 0 ? 'bg-teal-950' : 'bg-teal-900'} hover:bg-teal-800 transition-colors`}
                >
                  <td className="px-3 py-2 text-white border-r border-teal-700">{row.lineHour}</td>
                  <td className="px-3 py-2 text-white border-r border-teal-700">{row.fbe}</td>
                  <td className="px-3 py-2 text-white border-r border-teal-700">{row.rej || ''}</td>
                  <td className="px-3 py-2 text-white border-r border-teal-700">{row.rejFbe || ''}</td>
                  <td className="px-3 py-2 text-white">{row.rejPercent}</td>
                </tr>
              ))}
              <tr className="bg-teal-800 font-semibold border-t-2 border-teal-400">
                <td className="px-3 py-2 text-white border-r border-teal-600">{productionTotal.lineHour}</td>
                <td className="px-3 py-2 text-white border-r border-teal-600">{productionTotal.fbe}</td>
                <td className="px-3 py-2 text-white border-r border-teal-600">{productionTotal.rej}</td>
                <td className="px-3 py-2 text-white border-r border-teal-600">{productionTotal.rejFbe}</td>
                <td className="px-3 py-2 text-white">{productionTotal.rejPercent}</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Customer Details Table */}
        <div className="overflow-x-hidden max-h-[562px] relative rounded-xl">
          <table className="w-full">
            <thead className="bg-teal-700 sticky top-0 z-10 ">
              <tr>
                <th className="px-2 py-2 text-left text-white border-r border-teal-600">Customer</th>
                <th className="px-2 py-2 text-left text-white border-r border-teal-600">NickName</th>
                <th className="px-2 py-2 text-left text-white border-r border-teal-600">MoldNo.</th>
                <th className="px-2 py-2 text-left text-white border-r border-teal-600">ERP CODE</th>
                <th className="px-2 py-2 text-left text-white border-r border-teal-600">Rej PCS</th>
                <th className="px-2 py-2 text-left text-white border-r border-teal-600">R.Descr.</th>
                <th className="px-2 py-2 text-left text-white">RejCost (Lakh)</th>
              </tr>
            </thead>
            <tbody>
              {dataWithRejCost.map((row, index) => (
                <tr
                  key={index}
                  className={`${index % 2 === 0 ? 'bg-teal-950' : 'bg-teal-900'} hover:bg-teal-800 transition-colors`}
                >
                  <td className="px-3 py-2 text-white border-r border-teal-700">{row.Customer}</td>
                  <td className="px-3 py-2 text-white border-r border-teal-700">{row.Category}</td>
                  <td className="px-3 py-2 text-white border-r border-teal-700">{row.ToolNo}</td>
                  <td className="px-3 py-2 text-white border-r border-teal-700">{row.ERPCode}</td>
                  <td className="px-3 py-2 text-white border-r border-teal-700">{row.RejPCS}</td>
                  <td className="px-3 py-2 text-white border-r border-teal-700">{row.RDescr}</td>
                  <td className="px-3 py-2 text-white">{(Number(row.rejCost || 0) / 100000).toFixed(2)}</td>
                </tr>
              ))}

              {/* Total Row */}
              <tr className="bg-teal-700 font-semibold sticky bottom-0 z-10 border-t-2 border-teal-800">
                <td className="px-3 py-2 text-white border-r border-teal-600">Total {customerTotal.Customer}</td>
                <td className="px-3 py-2 text-white border-r border-teal-600">{customerTotal.Category}</td>
                <td className="px-3 py-2 text-white border-r border-teal-600">{customerTotal.ToolNo}</td>
                <td className="px-3 py-2 text-white border-r border-teal-600">{customerTotal.ERPCode}</td>
                <td className="px-3 py-2 text-white border-r border-teal-600">{totalFilteredRejPCS}</td>
                <td className="px-3 py-2 text-white border-r border-teal-600">{customerTotal.RDescr}</td>
                <td className="px-3 py-2 text-white">{(FilteredRejCost / 100000).toFixed(2)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default DataTable;
