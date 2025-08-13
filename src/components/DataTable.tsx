import React, { useEffect, useState } from 'react';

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

  const [startDate, setStartDate] = useState('2025-07-01');
  const [endDate, setEndDate] = useState('2025-07-20');

  useEffect(() => {
    const fetchProductionData = async () => {
      try {
        const res = await fetch(
          `http://localhost:5000/api/dashboard/production-metrics?startDate=${startDate}&endDate=${endDate}`
        );
        const resData = await res.json();

        const formatted = resData.data.map((item: any) => ({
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
  }, [startDate, endDate]);

  useEffect(() => {
    const fetchCustomerData = async () => {
      try {
        const res = await fetch(
          `http://localhost:5000/api/dashboard/customer-details?startDate=${startDate}&endDate=${endDate}`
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
        });
      }
    };

    fetchCustomerData();
  }, [startDate, endDate]);

  // 🔍 Filter logic for customer data
  const filteredCustomerData = customerData.filter((row) => {
    return (
      (!filters.customer || row.Customer.toLowerCase().includes(filters.customer.toLowerCase())) &&
      (!filters.erpCode || row.ERPCode.toLowerCase().includes(filters.erpCode.toLowerCase())) &&
      (!filters.reason || row.RDescr.toLowerCase().includes(filters.reason.toLowerCase())) &&
      (!filters.toolNo || row.ToolNo.toLowerCase().includes(filters.toolNo.toLowerCase())) &&
      (!filters.line || row.Category.toLowerCase().includes(filters.line.toLowerCase()))
    );
  });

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
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Production Metrics Table */}
        <div className="overflow-x-auto">
          <table className="w-full border border-teal-600 rounded-lg overflow-hidden">
            <thead className="bg-teal-900">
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
        <div className="overflow-x-auto">
          <table className="w-full border border-teal-600 rounded-lg overflow-hidden">
            <thead className="bg-teal-900">
              <tr>
                <th className="px-3 py-2 text-left text-white border-r border-teal-600">Customer</th>
                <th className="px-3 py-2 text-left text-white border-r border-teal-600">Category</th>
                <th className="px-3 py-2 text-left text-white border-r border-teal-600">Tool No</th>
                <th className="px-3 py-2 text-left text-white border-r border-teal-600">ERP CODE</th>
                <th className="px-3 py-2 text-left text-white border-r border-teal-600">Rej PCS</th>
                <th className="px-3 py-2 text-left text-white border-r border-teal-600">R.Descr.</th>
                <th className="px-3 py-2 text-left text-white">Cost(€)</th>
              </tr>
            </thead>
            <tbody>
              {filteredCustomerData.map((row, index) => (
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
                  <td className="px-3 py-2 text-white">{row.Cost}</td>
                </tr>
              ))}
              <tr className="bg-teal-800 font-semibold border-t-2 border-teal-400">
                <td className="px-3 py-2 text-white border-r border-teal-600">Total {customerTotal.Customer}</td>
                <td className="px-3 py-2 text-white border-r border-teal-600">{customerTotal.Category}</td>
                <td className="px-3 py-2 text-white border-r border-teal-600">{customerTotal.ToolNo}</td>       {/* // .includes('>') ? row.ToolNo.split('>').pop() : row.ToolNo this is for the last digit after "">"*/}
                <td className="px-3 py-2 text-white border-r border-teal-600">{customerTotal.ERPCode}</td>
                <td className="px-3 py-2 text-white border-r border-teal-600">{customerTotal.RejPCS}</td>
                <td className="px-3 py-2 text-white border-r border-teal-600">{customerTotal.RDescr}</td>
                <td className="px-3 py-2 text-white">{customerTotal.Cost}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default DataTable;
