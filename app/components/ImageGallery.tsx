"use client";

import {useState} from "react";


export default function ImageGallery(){

const [imgs,setImgs]=useState<string[]>([]);



function upload(e:React.ChangeEvent<HTMLInputElement>){

const files=e.target.files;

if(files){

setImgs(

Array.from(files).map(file=>

URL.createObjectURL(file)

)

);

}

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

Drone Image Gallery

</h2>



<label

className="
border
border-dashed
border-yellow-500/30

rounded-xl

h-32

flex

items-center

justify-center

cursor-pointer
"
>


<input

hidden

multiple

type="file"

accept="image/*"

onChange={upload}

/>


UPLOAD DRONE IMAGES


</label>



<div className="grid grid-cols-3 gap-4 mt-6">


{

imgs.map((img,i)=>(


<img

key={i}

src={img}

className="
h-32

w-full

object-cover

rounded-xl
"

/>

))

}


</div>



</div>


)

}