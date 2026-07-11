"use client";


export default function DroneStatus(){


return(

<div

className="
bg-[#0b0b0b]

border
border-yellow-500/20

rounded-3xl

p-8
"
>


<h2 className="text-2xl font-bold mb-6">

Drone Status

</h2>



<div className="space-y-5">


<p>Battery : 
<span className="text-yellow-500"> 97%</span>
</p>


<p>Connection :
<span className="text-green-500"> ONLINE</span>
</p>


<p>Altitude :
<span> 45 meters</span>
</p>


<p>Signal :
<span className="text-yellow-500"> Excellent</span>
</p>



</div>



</div>

)


}