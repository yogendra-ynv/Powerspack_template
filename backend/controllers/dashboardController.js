const { sql, getPool } = require('../config/database');

// Get production metrics data (Left table) — via stored procedure
const getProductionMetrics = async (req, res) => {
  try {
    const {
      startDate,
      endDate,
      // SP-supported filters:
      erpCode,
      customerName,
      MoldNumber,
      // Ignored by SP for now (kept for future extension):
      shiftCode,
      machineCode,
    } = req.query;

    if (!startDate || !endDate) {
      return res.status(400).json({ error: 'startDate and endDate are required' });
    }

    const pool = await getPool();
    const request = pool.request();

    // Stored proc expects DATE (not DATETIME)
    request.input('FromDate', sql.Date, new Date(startDate));
    request.input('ToDate', sql.Date, new Date(endDate));
    request.input('ERPCode', sql.NVarChar(50), erpCode || null);
    request.input('CustomerName', sql.NVarChar(100), customerName || null);
    request.input('MoldNumber', sql.NVarChar(100), MoldNumber || null);
    request.input('ShiftCode', sql.NVarChar(1), shiftCode || null);

    // Fully-qualify if proc is in Demolding_PN3
    const spResult = await request.execute('[Demolding_PN3].dbo.Temp_GetProdRej');

    // SP returns: ShiftProductionHr, TotalProdFBE, TotalRejPCS, TotalRejFBE
    const rows = spResult.recordset || [];
    const byHour = new Map(rows.map(r => [Number(r.ShiftProductionHr), r]));

    // Ensure hours 1–12 and compute % like before
    const data = Array.from({ length: 12 }, (_, i) => {
      const hr = i + 1;
      const r = byHour.get(hr) || { TotalProdFBE: 0, TotalRejPCS: 0, TotalRejFBE: 0 };
      const FBE = Number(r.TotalProdFBE) || 0;
      const Rej = Number(r.TotalRejPCS) || 0;
      const RejFBE = Number(r.TotalRejFBE) || 0;
      const RejPercent = FBE > 0 ? ((Rej / FBE) * 100).toFixed(2) + '%' : '0%';
      return { LineHour: hr, FBE, Rej, RejFBE, RejPercent };
    });

    // Totals
    const totals = data.reduce(
      (acc, row) => ({
        FBE: acc.FBE + row.FBE,
        Rej: acc.Rej + row.Rej,
        RejFBE: acc.RejFBE + row.RejFBE,
      }),
      { FBE: 0, Rej: 0, RejFBE: 0 }
    );
    totals.RejPercent = totals.FBE > 0 ? ((totals.Rej / totals.FBE) * 100).toFixed(2) + '%' : '0%';

    res.json({ data, totals: { LineHour: 'Total', ...totals } });
  } catch (error) {
    console.error('Error fetching production metrics (SP):', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Get customer details data (Right table)
const getCustomerDetails = async (req, res) => {
  try {
    const { startDate, endDate, shiftCode, machineCode, erpCode ,dayName } = req.query;

    let pool;
    try {
      pool = await getPool();
    } catch (connectionError) {
      console.error('❌ Database connection failed:', connectionError.message || connectionError);
      return res.status(500).json({ "inshort connection url problem": 'Database connection failed' });
    }

    let query = `
      SELECT 
        ci.CustomerName AS Customer,
         pr.MoldNumber AS ToolNo,
        pr.ERPCode,
        pr.ShiftCode AS shiftCode,
        pr.MachineCode,
        ci.NickName AS Category,
        rc.Description AS RDescr,
        ci.Cost_PerUnit AS Cost,
       
        COUNT(pr.RowID) AS RejPCS
      FROM [dbo].[PU_PartRejection] pr 
      INNER JOIN [dbo].[Cor_ReasonCodes] rc 
        ON pr.ReasonCode = rc.ReasonCode
      INNER JOIN (
        SELECT DISTINCT ERPCode, CustomerName, NickName, ItemName, Cost_PerUnit
        FROM dbo.cor_items
      ) AS ci 
        ON pr.ERPCode = ci.ERPCode
        WHERE pr.Productiondate >= @startDate
        AND pr.Productiondate <= @endDate
    `;

    const request = pool.request();
    request.input('startDate', sql.DateTime, startDate);
    request.input('endDate', sql.DateTime, endDate);

    if (shiftCode) {
      query += ' AND pr.ShiftCode = @shiftCode';
      request.input('shiftCode', sql.VarChar, shiftCode);
    }

    if (machineCode) {
      query += ' AND pr.MachineCode = @machineCode';
      request.input('machineCode', sql.VarChar, machineCode);
    }

    if (erpCode) {
      query += ' AND pr.ERPCode = @erpCode';
      request.input('erpCode', sql.VarChar, erpCode);
    }

    if (dayName) {
  query += ' AND ps.DayName = @dayName';
  request.input('dayName', sql.VarChar, dayName);
}

    query += `
      GROUP BY 
        ci.CustomerName, pr.MoldNumber, ci.NickName, 
        pr.ERPCode, pr.MachineCode, rc.Description, ci.Cost_PerUnit, pr.ShiftCode
      ORDER BY COUNT(pr.RowID) DESC
    `;

    const result = await request.query(query);

    // Calculate totals
    const totals = result.recordset.reduce(
      (acc, row) => ({
        RejPCS: acc.RejPCS + row.RejPCS,
        Cost: acc.Cost + (row.Cost * row.RejPCS),
      }),
      { RejPCS: 0, Cost: 0 }
    );

    res.json({
      data: result.recordset,
      totals: {
        Customer: '',
        Category: '',
        ToolNo: '',
        ERPCode: '',
        MachineCode: '',
        RejPCS: totals.RejPCS,
        dayName: '',
        shiftCode: '',
        RDescr: '',
         DayName: '',   
        Cost: Math.round(totals.Cost),
      },
    });
  } catch (error) {
    console.error('Error fetching customer details:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Get weekly schedule data
const getWeeklySchedule = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;

    const pool = await getPool();

    const query = `
      SELECT 
        rpt.ShiftCode,
        rpt.DayName,
        COUNT(pr.RowID) AS RejectionCount,
        SUM(rpt.FBE_Unit) AS TotalFBEUnits,
        CASE 
          WHEN SUM(rpt.FBE_Unit) = 0 THEN '0%'
          ELSE FORMAT((CAST(COUNT(pr.RowID) AS FLOAT) / SUM(rpt.FBE_Unit)) * 100, 'N2') + '%'
        END AS RejPercent
      FROM [Demolding_PN3].[dbo].[Rpt_ProductionShiftSummary] rpt
      LEFT JOIN [dbo].[PU_PartRejection] pr 
        ON pr.MachineCode = rpt.MachineCode
       AND pr.ProductionDate = rpt.ProductionDate
       AND pr.ShiftCode = rpt.ShiftCode
      WHERE rpt.ProductionDate >= @startDate
        AND rpt.ProductionDate <= @endDate
      GROUP BY rpt.ShiftCode, rpt.DayName
      ORDER BY rpt.ShiftCode, 
        CASE rpt.DayName
          WHEN 'Monday' THEN 1
          WHEN 'Tuesday' THEN 2
          WHEN 'Wednesday' THEN 3
          WHEN 'Thursday' THEN 4
          WHEN 'Friday' THEN 5
          WHEN 'Saturday' THEN 6
          WHEN 'Sunday' THEN 7
        END
    `;

    const request = pool.request();
    request.input('startDate', sql.DateTime, startDate);
    request.input('endDate', sql.DateTime, endDate);

    const result = await request.query(query);
    res.json(result.recordset);
  } catch (error) {
    console.error('Error fetching weekly schedule:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Get filter options
const getFilterOptions = async (req, res) => {
  try {
    const pool = await getPool();

    const shiftsQuery = `
      SELECT DISTINCT ShiftCode 
      FROM [Demolding_PN3].[dbo].[Rpt_ProductionShiftSummary]
      WHERE ShiftCode IS NOT NULL
      ORDER BY ShiftCode
    `;

    const machinesQuery = `
      SELECT DISTINCT MachineCode 
      FROM [Demolding_PN3].[dbo].[Rpt_ProductionShiftSummary]
      WHERE MachineCode IS NOT NULL
      ORDER BY MachineCode
    `;

    const customersQuery = `
      SELECT DISTINCT CustomerName 
      FROM [Demolding_PN3].[dbo].[Rpt_ProductionShiftSummary]
      WHERE CustomerName IS NOT NULL
      ORDER BY CustomerName
    `;

    const erpCodesQuery = `
      SELECT DISTINCT ERPCode 
      FROM [dbo].[PU_PartRejection]
      WHERE ERPCode IS NOT NULL
      ORDER BY ERPCode
    `;

    const reasonsQuery = `
      SELECT ReasonCode, Description 
      FROM [dbo].[Cor_ReasonCodes]
      WHERE IsActive = '1'
      ORDER BY Description
    `;

    const dayQuery = `
      SELECT DayName 
      FROM [Demolding_PN3].[dbo].[Rpt_ProductionShiftSummary]
      WHERE DayName IS NOT NULL
      GROUP BY DayName
      ORDER BY 
        CASE DayName
          WHEN 'Monday' THEN 1
          WHEN 'Tuesday' THEN 2
          WHEN 'Wednesday' THEN 3
          WHEN 'Thursday' THEN 4
          WHEN 'Friday' THEN 5
          WHEN 'Saturday' THEN 6
          WHEN 'Sunday' THEN 7
        END
    `;

    const [shifts, machines, customers, erpCodes, reasons, days] = await Promise.all([
      pool.request().query(shiftsQuery),
      pool.request().query(machinesQuery),
      pool.request().query(customersQuery),
      pool.request().query(erpCodesQuery),
      pool.request().query(reasonsQuery),
      pool.request().query(dayQuery),
    ]);

   res.json({
  shifts: shifts.recordset,                                 
  machines: machines.recordset,                          
  customers: customers.recordset.map(c => ({ CustomerName: c.CustomerName })),
  erpCodes: erpCodes.recordset.map(e => ({ ERPCode: e.ERPCode })),
  reasons: reasons.recordset.map(r => ({ ReasonCode: r.ReasonCode, Description: r.Description })),
  days: days.recordset.map(d => ({ DayName: d.DayName })),
  // toolNos: toolNos.recordset.map(t => ({ ToolNo: t.ToolNo })), // <-- NEW
});
  } catch (error) {
    console.error('Error fetching filter options:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = {
  getProductionMetrics,
  getCustomerDetails,
  getWeeklySchedule,
  getFilterOptions,
};
