"use client";

import { useState } from "react";


export default function UploadSection({
  setResult,
  setScanImage
}:any){


const [image,setImage] = useState<string | null>(null);

const [loading,setLoading] = useState(false);




function upload(e:any){

const file = e.target.files[0];


if(file){

const imgURL = URL.createObjectURL(file);


setImage(imgURL);

setScanImage(imgURL);


}

}





function scan(){


if(!image){

alert("Please upload solar panel image first");

return;

}



setLoading(true);



setTimeout(()=>{


const output = {

defect:"Crack Detected",

confidence:"91%",

risk:"HIGH"

};



setResult(output);



const voice =
new SpeechSynthesisUtterance(
"Warning. Solar panel defect detected. Crack detected. Risk level high."
);


window.speechSynthesis.speak(voice);



setLoading(false);



},2000);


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



<h2 className="text-2xl font-bold mb-6">

AI Vision Scanner

</h2>





<label

className="
h-52

border
border-dashed
border-yellow-500/30

rounded-xl

flex
items-center
justify-center

cursor-pointer
"

>



<input

hidden

type="file"

accept="image/*"

onChange={upload}

/>



{

image ?


<img

src={image}

className="
w-full
h-full

object-cover

rounded-xl
"

/>


:


<p className="text-gray-400">

UPLOAD SOLAR PANEL IMAGE

</p>


}



</label>








<button

onClick={scan}

className="
mt-6

w-full

p-4

rounded-xl

bg-yellow-500

text-black

font-bold
"

>



{

loading ?

"AI SCANNING..."

:

"START AI INSPECTION"

}



</button>





</div>


)

}