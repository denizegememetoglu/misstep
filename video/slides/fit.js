(function(){function f(){var s=Math.min(innerWidth/1920,innerHeight/1080);var e=document.getElementById("stage");
e.style.transform="scale("+s+")";e.style.left=((innerWidth-1920*s)/2)+"px";e.style.top=((innerHeight-1080*s)/2)+"px"}
addEventListener("resize",f);f()})();
