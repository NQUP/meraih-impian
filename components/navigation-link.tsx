"use client";

import NextLink,{useLinkStatus} from "next/link";
import type {ComponentProps} from "react";

// Next controls the lifetime: cached links skip this indicator; interrupted links stop it.
function NavigationProgress(){
 const {pending}=useLinkStatus();
 return pending?<span className="navigation-progress" aria-hidden="true"/>:null;
}

export default function NavigationLink({children,...props}:ComponentProps<typeof NextLink>){
 return <NextLink {...props}>{children}<NavigationProgress/></NextLink>;
}
