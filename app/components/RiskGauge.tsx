"use client";


export default function RiskGauge({result}:any){


let riskValue = 0;


if(result.risk==="HIGH"){
riskValue = 85;
}

else if(result.risk==="MEDIUM"){
riskValue = 50;
}

else{
riskValue = 0;
}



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


<h2

className="
text-2xl
font-bold

mb-8
"

>

AI Risk Analysis

</h2>





<div

className="
flex
flex-col

items-center
"

>



<div

className="
w-48
h-48

rounded-full

border-[14px]
border-yellow-500

flex

items-center

justify-center

bg-black
"

>


<h1

className="
text-5xl

font-bold

text-yellow-500
"

>

{riskValue}%

</h1>


</div>





<p

className="
mt-8

text-gray-400

tracking-widest
"

>

CURRENT DAMAGE RISK

</p>





<h2

className="
mt-5

text-3xl

font-bold

text-yellow-500
"

>


{result.risk}


</h2>



</div>



</div>


)

}