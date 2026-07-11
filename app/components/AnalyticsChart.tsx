"use client";

import { useEffect, useState } from "react";

import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
} from "recharts";


export default function AnalyticsChart() {


  const [defect, setDefect] =
    useState("");


  useEffect(() => {


    function loadData() {

      const savedDefect =
        localStorage.getItem("defect") || "";

      setDefect(savedDefect);

    }


    loadData();


    window.addEventListener(
      "scanComplete",
      loadData
    );


    return () => {

      window.removeEventListener(
        "scanComplete",
        loadData
      );

    };


  }, []);




  const defective =
    defect !== "" &&
    defect !== "Non-Defective";



  const data = [

    {
      name: "Healthy",
      value: defective ? 0 : 1,
    },


    {
      name: "Defective",
      value: defective ? 1 : 0,
    },

  ];





  return (


    <div
      className="
      bg-white/10
      rounded-2xl
      p-6
      border
      border-white/10
      "
    >


      <h2
        className="
        text-2xl
        font-bold
        mb-5
        "
      >

        📈 Solar Health Graph

      </h2>



      <div
        className="
        w-full
        h-72
        "
      >


        <ResponsiveContainer>


          <PieChart>


            <Pie

              data={data}

              dataKey="value"

              nameKey="name"

              outerRadius={90}

              label

            >


              <Cell fill="#22c55e" />

              <Cell fill="#ef4444" />


            </Pie>


            <Tooltip />


          </PieChart>


        </ResponsiveContainer>


      </div>



      <div
        className="
        flex
        gap-5
        mt-4
        "
      >

        <p>🟢 Healthy</p>

        <p>🔴 Defective</p>


      </div>



    </div>


  );


}