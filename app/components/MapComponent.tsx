"use client";

import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";

import "leaflet/dist/leaflet.css";


export default function MapComponent() {

return (

<div
className="
bg-[#0b0b0b]

border
border-yellow-500/20

rounded-3xl

p-8

shadow-[0_0_40px_rgba(0,0,0,0.8)]
"
>


<h2
className="
text-2xl
font-bold
text-white
mb-6
"
>

Mission Location

</h2>


<div
className="
h-[350px]

rounded-2xl

overflow-hidden

border
border-yellow-500/20
"
>


<MapContainer

center={[12.9716,77.5946]}

zoom={13}

style={{
height:"100%",
width:"100%"
}}

>


<TileLayer

url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"

/>


<Marker position={[12.9716,77.5946]}>

<Popup>

Drone Location

</Popup>

</Marker>


</MapContainer>


</div>


</div>

);

}