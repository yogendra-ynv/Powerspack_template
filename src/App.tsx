//App.tsx

// import React from 'react';
import Header from './components/Header';
import FilterBar from './components/FilterBar';
import DataTable from './components/DataTable';
import WeeklyGrid from './components/WeeklyGrid';
import { useState } from 'react';

function App() {
  const[filters,setFilters]=useState({
      day: '',
    shift: '',
    customer: '',
    erpCode: '',
    reason: '',
    toolNo: '',
    line: '',
  });
  return (

    <div className="min-h-screen bg-slate-900">
      <Header />

      <FilterBar filters={filters} setFilters={setFilters}/>
      
      {/* Data Tables */}
      <div className="p-4">
        <DataTable filters={filters} />
      </div>

      {/* Weekly Schedule Grid */}
      <div className="mx-4 mb-4">
        <WeeklyGrid />
      </div>
    </div>
  );
}

export default App;