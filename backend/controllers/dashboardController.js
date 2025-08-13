const { sql, getPool } = require('../config/database');

// Get production metrics data (Left table)
const getProductionMetrics = async (req, res) => {
  try {
    const { startDate, endDate, shiftCode, machineCode, erpCode } = req.query;
  
    const pool = await getPool();
    
    let query = `
      WITH HourlyData AS (
  SELECT 
    pr.ShiftWorkingHour AS LineHour,
    SUM(ci.FBE_Unit * ps.ProductionQty) AS FBE,         --FBE = (FBE_Unit * ProductionQty)
    COUNT(*) AS RejectionCount,
    SUM(ci.FBE_Unit) AS RejFBE
  FROM [dbo].[PU_PartRejection] pr
  INNER JOIN [dbo].[Cor_Items] ci ON pr.ERPCode = ci.ERPCode
  INNER JOIN [dbo].[ProductionSchedule] ps ON pr.RowID = ps.RowID
  WHERE pr.Productiondate >= @startDate 
    AND pr.Productiondate <= @endDate

    `;
    
    const request = pool.request();
    request.input('startDate', sql.DateTime, startDate);
    request.input('endDate', sql.DateTime, endDate);
    
    // Add optional filters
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
    
     query += `
        GROUP BY pr.ShiftWorkingHour
      ),
      AllHours AS (
        SELECT number AS LineHour
        FROM master.dbo.spt_values 
        WHERE type = 'P' AND number BETWEEN 1 AND 12
      )
      SELECT 
        ah.LineHour,
        ISNULL(hd.FBE, 0) AS FBE,
        ISNULL(hd.RejectionCount, 0) AS Rej,
        ISNULL(hd.RejectionCount * hd.FBE, 0) AS RejFBE,
        CASE 
          WHEN ISNULL(hd.FBE, 0) = 0 THEN '0%'
          ELSE FORMAT((hd.RejectionCount * 1.0 / hd.FBE) * 100, 'N2') + '%'   --rej%=Rej. PCS / FBE x 100)
        END AS RejPercent
      FROM AllHours ah
      LEFT JOIN HourlyData hd ON ah.LineHour = hd.LineHour
      ORDER BY ah.LineHour
    `;
    
    const result = await request.query(query);
    
    // Calculate totals
    const totals = result.recordset.reduce((acc, row) => ({
      FBE: acc.FBE + row.FBE,
      Rej: acc.Rej + row.Rej,
      RejFBE: acc.RejFBE + row.RejFBE
    }), { FBE: 0, Rej: 0, RejFBE: 0 });
    
    totals.RejPercent = totals.FBE > 0 ? 
      ((totals.Rej / totals.FBE) * 100).toFixed(2) + '%' : '0%';
    
    res.json({
      data: result.recordset,
      totals: {
        LineHour: 'Total',
        ...totals
      }
    });
    
  } catch (error) {
    console.error('Error fetching production metrics:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

// Get customer details data (Right table)
const getCustomerDetails = async (req, res) => {
  try {
    const { startDate, endDate, shiftCode, machineCode, erpCode } = req.query;

    let pool;
    try {
      // 🔍 Try connecting to the database
      pool = await getPool();
    } catch (connectionError) {
      console.error('❌ Database connection failed:', connectionError.message || connectionError);
      return res.status(500).json({ "inshort connection url problem": 'Database connection failed' });
    }

    // const pool = await getPool();
    
    // rc for reasoncode ,pr for partRejection , ci for Cor_Item   
    let query = `
      SELECT 
        ci.CustomerPartNumber as Customer,
        ci.NickName as Category,
        ci.MoldNumber as ToolNo,
        ci.ERPCode,
        COUNT(*) as RejPCS,
        rc.Description as RDescr,
        ci.Cost_PerUnit as Cost
      FROM [dbo].[PU_PartRejection] pr
      INNER JOIN [dbo].[Cor_Items] ci ON pr.ERPCode = ci.ERPCode
      INNER JOIN [dbo].[Cor_ReasonCodes] rc ON pr.ReasonCode = rc.ReasonCode
      WHERE pr.Productiondate >= @startDate 
        AND pr.Productiondate <= @endDate
    `;
    
    const request = pool.request();
    request.input('startDate', sql.DateTime, startDate);
    request.input('endDate', sql.DateTime, endDate);
    
    // Add optional filters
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
    
    query += `
      GROUP BY ci.CustomerPartNumber, ci.NickName, ci.MoldNumber, 
               ci.ERPCode, rc.Description, ci.Cost_PerUnit
      ORDER BY COUNT(*) DESC
    `;
    
    const result = await request.query(query);
    
    // Calculate totals
    const totals = result.recordset.reduce((acc, row) => ({
      RejPCS: acc.RejPCS + row.RejPCS,
      Cost: acc.Cost + (row.Cost * row.RejPCS)
    }), { RejPCS: 0, Cost: 0 });
    
    res.json({
      data: result.recordset,
      totals: {
        Customer: '',
        Category: '',
        ToolNo: '',
        ERPCode: '',
        RejPCS: totals.RejPCS,
        RDescr: '',
        Cost: Math.round(totals.Cost)
      }
    });
    
  } catch (error) {
    console.error('Error fetching customer details:');
    res.status(500).json({ 'fine': 'Internal server error' });
  }
};

// Get weekly schedule data
const getWeeklySchedule = async (req, res) => {
  try {
    const { startDate, endDate } = req.query;
  
    const pool = await getPool();
    
    const query = `
      SELECT 
        pr.ShiftCode,
        DATENAME(WEEKDAY, pr.Productiondate) as DayName,
        COUNT(*) as RejectionCount,
        ci.FBE_Unit,
        CASE 
          WHEN SUM(ci.FBE_Unit) = 0 THEN '0%'
          ELSE FORMAT((CAST(COUNT(*) as FLOAT) / SUM(ci.FBE_Unit)) * 100, 'N2') + '%'
        END as RejPercent
      FROM [dbo].[PU_PartRejection] pr
      INNER JOIN [dbo].[Cor_Items] ci ON pr.ERPCode = ci.ERPCode
      WHERE pr.Productiondate >= @startDate 
        AND pr.Productiondate <= @endDate
      GROUP BY pr.ShiftCode, DATENAME(WEEKDAY, pr.Productiondate), ci.FBE_Unit
      ORDER BY pr.ShiftCode, 
        CASE DATENAME(WEEKDAY, pr.Productiondate)
          WHEN 'Monday' THEN 1
          WHEN 'Tuesday' THEN 2
          WHEN 'Wednesday' THEN 3
          WHEN 'Thursday' THEN 4
          WHEN 'Friday' THEN 5
          WHEN 'Saturday' THEN 6
          WHEN 'Sunday' THEN 7
        END
    `;
    console.log('error',query);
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
    
    // Get shifts
    const shiftsQuery = `
      SELECT DISTINCT ShiftCode, ShiftName 
      FROM [dbo].[mstShifts] 
      WHERE IsActive = 1
      ORDER BY ShiftCode
    `;
    
    // Get machines/lines
    const machinesQuery = `
      SELECT DISTINCT MachineCode 
      FROM [dbo].[PU_PartRejection]
      ORDER BY MachineCode
    `;
    
    // Get customers
    const customersQuery = `
      SELECT DISTINCT CustomerPartNumber 
      FROM [dbo].[Cor_Items]
      WHERE CustomerPartNumber IS NOT NULL
      ORDER BY CustomerPartNumber
    `;
    
    // Get ERP codes
    const erpCodesQuery = `
      SELECT DISTINCT ERPCode 
      FROM [dbo].[Cor_Items]
      ORDER BY ERPCode
    `;
    
    // Get reasons
    const reasonsQuery = `
      SELECT ReasonCode, Description 
      FROM [dbo].[Cor_ReasonCodes]
      WHERE IsActive = '1'
      ORDER BY Description
    `;
    
    const [shifts, machines, customers, erpCodes, reasons] = await Promise.all([
      pool.request().query(shiftsQuery),
      pool.request().query(machinesQuery),
      pool.request().query(customersQuery),
      pool.request().query(erpCodesQuery),
      pool.request().query(reasonsQuery)
    ]);
    
    res.json({
      shifts: shifts.recordset,
      machines: machines.recordset,
      customers: customers.recordset,
      erpCodes: erpCodes.recordset,
      reasons: reasons.recordset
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
  getFilterOptions
};