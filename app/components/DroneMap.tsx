"use client";

import {
  MapContainer,
  TileLayer,
  Marker,
  Popup
} from "react-leaflet";

import "leaflet/dist/leaflet.css";


export default function DroneMap(){


return(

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

🗺️ Drone GPS Tracking

</h2>



<MapContainer

center={[12.9716,77.5946]}

zoom={16}

style={{
height:"300px",
width:"100%",
borderRadius:"15px"
}}

>


<TileLayer

url=
"https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"

/>



<Marker

position={[12.9716,77.5946]}

>


<Popup>

⚠️ Defective Solar Panel Found

</Popup>


</Marker>



</MapContainer>


</div>

);


}