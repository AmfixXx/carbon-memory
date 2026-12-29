import {prediction,indexed,file,pointID} from './locator.js?v=4';
export function frames(id,vol,s){
 const p=CM.pick,other=prediction(s),changed=other&&other!==vol;
 const label=changed?p('Różne rekonstrukcje','Different reconstructions','Ricostruzioni diverse','Reconstructions différentes','Verschiedene Rekonstruktionen','Διαφορετικές ανακατασκευές'):
  other?p('Ten sam wolumen','Same volume','Stesso volume','Même volume','Gleiches Volumen','Ίδιος όγκος'):
  p('Brak ID predykcji','No prediction ID','ID previsione assente','ID de prédiction absent','Keine Vorhersage-ID','Χωρίς ID πρόβλεψης');
 return '<div class="pt-warning'+(changed?' pt-mismatch':'')+'"><strong>'+label+'</strong><div>TIFXYZ · '+vol+'<br>'+p('Predykcja','Prediction','Previsione','Prédiction','Vorhersage','Πρόβλεψη')+' · '+(other||'—')+'</div>'+
 p('Położenie pikseli na ilustracji wymaga osobnego dopasowania. Nie przenoś ich na siatkę.','Image pixels need independent registration. Do not copy them onto the mesh.','I pixel richiedono una registrazione indipendente. Non trasferirli sulla superficie.','Un recalage indépendant est nécessaire. Ne copiez pas les pixels sur le maillage.','Bildpixel erfordern eine eigene Registrierung. Nicht auf das Netz übertragen.','Τα εικονοστοιχεία χρειάζονται ανεξάρτητη ευθυγράμμιση. Μη μεταφέρετε τις θέσεις τους στο πλέγμα.')+'</div>';
}
let cached;
export async function showFrame(el,id,today,s){
 if(!el||!indexed(id))return;
 try {
  const idx=await (cached??=file('manifest.json'));
  if(!el.isConnected)return;
  const map=idx[id].map;
  let start=0;
  for(const seg of map.segments){
   if(seg.folder===s[2]){
    el.innerHTML=frames(id,map.vol,s)+'<a class="link" href="#atlas/point/'+id+'/'+today+'/'+pointID(map.vol,start+Math.floor(seg.count/2))+'">'+CM.pick('Przykładowy punkt siatki','Example mesh point','Punto di esempio','Exemple de point du maillage','Beispielpunkt im Netz','Δείγμα σημείου πλέγματος')+' ↗</a>';
    return;
   }
   start+=seg.count;
  }
 }catch{cached=null;el.textContent=CM.pick('Nie zweryfikowano siatki.','Mesh unverified.','Superficie non verificata.','Maillage non vérifié.','Netz nicht geprüft.','Μη επαληθευμένο πλέγμα.')}
}
