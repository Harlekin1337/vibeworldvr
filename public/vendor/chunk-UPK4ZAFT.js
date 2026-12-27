import{d as U}from"./chunk-E744JVT3.js";import{P as At,Q as Mt,R as G}from"./chunk-W5H5T6R4.js";import{a as Et}from"./chunk-E4LGIJDE.js";import{a as s,q as C}from"./chunk-MM223FAD.js";import{De as dt,Ed as X,Ee as wt,Fg as Y,Ng as _t,Pd as lt,Qd as tt,Rd as gt,Td as z,Zd as yt,_d as M,_e as St,bf as xt,dd as I,dh as b,ed as D,eh as P,fd as ft,gd as a,if as bt,jg as Pt,kf as V,lf as H,m as ht,md as O,td as mt,xd as vt,zd as L}from"./chunk-4PP3U7QJ.js";var Dt=.8,Z=class{constructor(t){this.world=t}enableBrowserControls(t){if(!t)return;let e=typeof t=="object"?{keyboard:t.keyboard,gamepad:t.gamepad}:void 0;this.world.input.actions.enableDefaultBindings("browser-first-person",e)}getMoveAxis(t){let e=this.world.input.actions.getAxis2D(U.LocomotionMove);return t.set(e.x,e.y)}getMovementReferenceQuaternion(t){return this.world.session?this.world.player.head.getWorldQuaternion(t):this.world.camera.getWorldQuaternion(t),t}getJumpDown(){return this.world.input.actions.getButtonDown(U.LocomotionJump)}getTurnAxis(){return this.world.input.actions.getAxis1D(U.LocomotionTurn)}getTurnLeftDown(t){var e,i;return this.isHandMicroGestureMode(t)?(i=(e=this.world.input.xr.gamepads.right)===null||e===void 0?void 0:e.getButtonDownByIdx(5))!==null&&i!==void 0?i:!1:this.world.input.actions.getAxis1DEnteringNegative(U.LocomotionTurn,Dt)}getTurnRightDown(t){var e,i;return this.isHandMicroGestureMode(t)?(i=(e=this.world.input.xr.gamepads.right)===null||e===void 0?void 0:e.getButtonDownByIdx(6))!==null&&i!==void 0?i:!1:this.world.input.actions.getAxis1DEnteringPositive(U.LocomotionTurn,Dt)}shouldShowTurnSignals(t){return this.isHandMicroGestureMode(t)}getTeleportActive(t,e){var i,n;return t?!1:this.world.input.xr.isPrimary("hand","right")?e&&!((n=(i=this.world.input.xr.gamepads.right)===null||i===void 0?void 0:i.getButtonDownByIdx(9))!==null&&n!==void 0&&n):this.world.input.actions.getButtonPressed(U.LocomotionTeleportAim)}getTeleportCommit(t){var e,i;return this.world.input.xr.isPrimary("hand","right")?t&&((i=(e=this.world.input.xr.gamepads.right)===null||e===void 0?void 0:e.getButtonDownByIdx(9))!==null&&i!==void 0?i:!1):this.world.input.actions.getButtonUp(U.LocomotionTeleportAim)}getTeleportRay(t,e){return this.world.session?(this.world.player.raySpaces.right.getWorldPosition(t),this.world.player.raySpaces.right.getWorldDirection(e),!0):!1}isHandMicroGestureMode(t){return t&&this.world.input.xr.isPrimary("hand","right")}};function W(r,t){if(t instanceof Z)return t;throw new Error(`${r} must be registered through LocomotionSystem so locomotion subsystems share one input provider.`)}var{lerp:It}=I,Ot=`
	varying vec2 vUv;

	void main() {
		vUv = uv;
		vec4 modelPosition = modelMatrix * vec4(position, 1.0);
		vec4 viewPosition = viewMatrix * modelPosition;
		vec4 projectedPosition = projectionMatrix * viewPosition;

		gl_Position = projectedPosition;
	}
`,Vt=`
	uniform vec3 uColor;
	uniform float uAlpha;
	varying vec2 vUv;

	void main() {
		gl_FragColor = vec4(uColor, uAlpha * vUv.y);
	}
`,Ht=(r,t=0)=>{let e=new M(new wt(r,r*.5,.3,16,1,!0),new H({vertexShader:Ot,fragmentShader:Vt,uniforms:{uColor:{value:new L(t)},uAlpha:{value:0}},depthTest:!1,side:ht,transparent:!0}));return e.frustumCulled=!1,e.renderOrder=999,e.rotateX(Math.PI/2),e.position.z=-.15,e},R=class extends C({},{locomotor:{type:s.Object,default:void 0},inputProvider:{type:s.Object,default:void 0},maxSpeed:{type:s.Float32,default:5},comfortAssist:{type:s.Float32,default:.5},enableJumping:{type:s.Boolean,default:!0}}){constructor(){super(...arguments),this.movementVector=new a,this.movementDirection=new ft,this.input2D=new D,this.isMoving=!1,this.vignette=Ht(.3),this.vignetteAlphaTarget=0}init(){this.locomotor=this.config.locomotor.value,this.inputProvider=W("SlideSystem",this.config.inputProvider.value),this.camera.add(this.vignette)}destroy(){this.vignette.removeFromParent()}update(t){this.vignetteAlphaTarget=0,this.config.enableJumping.value&&this.inputProvider.getJumpDown()&&this.locomotor.jump(),this.inputProvider.getMoveAxis(this.input2D);{this.movementVector.set(this.input2D.x,0,this.input2D.y);let e=Math.min(this.input2D.length(),1);e>0?(this.inputProvider.getMovementReferenceQuaternion(this.movementDirection),this.movementVector.applyQuaternion(this.movementDirection),this.movementVector.y=0,this.movementVector.normalize().multiplyScalar(e*this.config.maxSpeed.value),this.locomotor.slide(this.movementVector),this.vignetteAlphaTarget=e*this.config.comfortAssist.value):this.isMoving&&(this.movementVector.set(0,0,0),this.locomotor.slide(this.movementVector)),this.isMoving=e>0,this.vignette.material.uniforms.uAlpha.value=It(this.vignette.material.uniforms.uAlpha.value,this.vignetteAlphaTarget,t*10)}}};var zt=new X,et=new a,k=class extends Pt{constructor(){super(),this.isLineSegmentsGeometry=!0,this.type="LineSegmentsGeometry";let t=[-1,2,0,1,2,0,-1,1,0,1,1,0,-1,0,0,1,0,0,-1,-1,0,1,-1,0],e=[-1,2,1,2,-1,1,1,1,-1,-1,1,-1,-1,-2,1,-2],i=[0,2,1,2,3,1,2,4,3,4,5,3,4,6,5,6,7,5];this.setIndex(i),this.setAttribute("position",new lt(t,3)),this.setAttribute("uv",new lt(e,2))}applyMatrix4(t){let e=this.attributes.instanceStart,i=this.attributes.instanceEnd;return e!==void 0&&(e.applyMatrix4(t),i.applyMatrix4(t),e.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this}setPositions(t){let e;t instanceof Float32Array?e=t:Array.isArray(t)&&(e=new Float32Array(t));let i=new Y(e,6,1);return this.setAttribute("instanceStart",new z(i,3,0)),this.setAttribute("instanceEnd",new z(i,3,3)),this.instanceCount=this.attributes.instanceStart.count,this.computeBoundingBox(),this.computeBoundingSphere(),this}setColors(t){let e;t instanceof Float32Array?e=t:Array.isArray(t)&&(e=new Float32Array(t));let i=new Y(e,6,1);return this.setAttribute("instanceColorStart",new z(i,3,0)),this.setAttribute("instanceColorEnd",new z(i,3,3)),this}fromWireframeGeometry(t){return this.setPositions(t.attributes.position.array),this}fromEdgesGeometry(t){return this.setPositions(t.attributes.position.array),this}fromMesh(t){return this.fromWireframeGeometry(new bt(t.geometry)),this}fromLineSegments(t){let e=t.geometry;return this.setPositions(e.attributes.position.array),this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new X);let t=this.attributes.instanceStart,e=this.attributes.instanceEnd;t!==void 0&&e!==void 0&&(this.boundingBox.setFromBufferAttribute(t),zt.setFromBufferAttribute(e),this.boundingBox.union(zt))}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new tt),this.boundingBox===null&&this.computeBoundingBox();let t=this.attributes.instanceStart,e=this.attributes.instanceEnd;if(t!==void 0&&e!==void 0){let i=this.boundingSphere.center;this.boundingBox.getCenter(i);let n=0;for(let o=0,d=t.count;o<d;o++)et.fromBufferAttribute(t,o),n=Math.max(n,i.distanceToSquared(et)),et.fromBufferAttribute(e,o),n=Math.max(n,i.distanceToSquared(et));this.boundingSphere.radius=Math.sqrt(n),isNaN(this.boundingSphere.radius)&&console.error("THREE.LineSegmentsGeometry.computeBoundingSphere(): Computed radius is NaN. The instanced position data is likely to have NaN values.",this)}}toJSON(){}};b.line={worldUnits:{value:1},linewidth:{value:1},resolution:{value:new D},dashOffset:{value:0},dashScale:{value:1},dashSize:{value:1},gapSize:{value:1}};P.line={uniforms:V.merge([b.common,b.fog,b.line]),vertexShader:`
		#include <common>
		#include <color_pars_vertex>
		#include <fog_pars_vertex>
		#include <logdepthbuf_pars_vertex>
		#include <clipping_planes_pars_vertex>

		uniform float linewidth;
		uniform vec2 resolution;

		attribute vec3 instanceStart;
		attribute vec3 instanceEnd;

		attribute vec3 instanceColorStart;
		attribute vec3 instanceColorEnd;

		#ifdef WORLD_UNITS

			varying vec4 worldPos;
			varying vec3 worldStart;
			varying vec3 worldEnd;

			#ifdef USE_DASH

				varying vec2 vUv;

			#endif

		#else

			varying vec2 vUv;

		#endif

		#ifdef USE_DASH

			uniform float dashScale;
			attribute float instanceDistanceStart;
			attribute float instanceDistanceEnd;
			varying float vLineDistance;

		#endif

		float trimSegmentAlpha( const in vec4 start, const in vec4 end ) {

			// compute the interpolation factor needed to trim the segment so it terminates
			// between the camera plane and the near plane

			// conservative estimate of the near plane
			float a = projectionMatrix[ 2 ][ 2 ]; // 3nd entry in 3th column
			float b = projectionMatrix[ 3 ][ 2 ]; // 3nd entry in 4th column

			// we need different nearEstimate formula for reversed and default depth buffer
			// a is positive with a reversed depth buffer so it can be used for controlling the code flow
			float nearEstimate = ( a > 0.0 ) ? ( - b / ( a + 1.0 ) ) : ( - 0.5 * b / a );

			return ( nearEstimate - start.z ) / ( end.z - start.z );

		}

		void main() {

			#ifdef USE_COLOR

				vColor.xyz = ( position.y < 0.5 ) ? instanceColorStart : instanceColorEnd;

			#endif

			float aspect = resolution.x / resolution.y;

			// camera space
			vec4 start = modelViewMatrix * vec4( instanceStart, 1.0 );
			vec4 end = modelViewMatrix * vec4( instanceEnd, 1.0 );

			#ifdef USE_DASH

				float lineDistanceStart = dashScale * instanceDistanceStart;
				float lineDistanceEnd = dashScale * instanceDistanceEnd;

			#endif

			#ifdef WORLD_UNITS

				worldStart = start.xyz;
				worldEnd = end.xyz;

			#else

				vUv = uv;

			#endif

			// special case for perspective projection, and segments that terminate either in, or behind, the camera plane
			// clearly the gpu firmware has a way of addressing this issue when projecting into ndc space
			// but we need to perform ndc-space calculations in the shader, so we must address this issue directly
			// perhaps there is a more elegant solution -- WestLangley

			bool perspective = ( projectionMatrix[ 2 ][ 3 ] == - 1.0 ); // 4th entry in the 3rd column

			if ( perspective ) {

				if ( start.z < 0.0 && end.z >= 0.0 ) {

					float alpha = trimSegmentAlpha( start, end );
					end.xyz = mix( start.xyz, end.xyz, alpha );

					#ifdef USE_DASH

						lineDistanceEnd = mix( lineDistanceStart, lineDistanceEnd, alpha );

					#endif

				} else if ( end.z < 0.0 && start.z >= 0.0 ) {

					float alpha = trimSegmentAlpha( end, start );
					start.xyz = mix( end.xyz, start.xyz, alpha );

					#ifdef USE_DASH

						lineDistanceStart = mix( lineDistanceEnd, lineDistanceStart, alpha );

					#endif

				}

			}

			#ifdef USE_DASH

				vLineDistance = ( position.y < 0.5 ) ? lineDistanceStart : lineDistanceEnd;
				vUv = uv;

			#endif

			// clip space
			vec4 clipStart = projectionMatrix * start;
			vec4 clipEnd = projectionMatrix * end;

			// ndc space
			vec3 ndcStart = clipStart.xyz / clipStart.w;
			vec3 ndcEnd = clipEnd.xyz / clipEnd.w;

			// direction
			vec2 dir = ndcEnd.xy - ndcStart.xy;

			// account for clip-space aspect ratio
			dir.x *= aspect;
			dir = normalize( dir );

			#ifdef WORLD_UNITS

				vec3 worldDir = normalize( end.xyz - start.xyz );
				vec3 tmpFwd = normalize( mix( start.xyz, end.xyz, 0.5 ) );
				vec3 worldUp = normalize( cross( worldDir, tmpFwd ) );
				vec3 worldFwd = cross( worldDir, worldUp );
				worldPos = position.y < 0.5 ? start: end;

				// height offset
				float hw = linewidth * 0.5;
				worldPos.xyz += position.x < 0.0 ? hw * worldUp : - hw * worldUp;

				// don't extend the line if we're rendering dashes because we
				// won't be rendering the endcaps
				#ifndef USE_DASH

					// cap extension
					worldPos.xyz += position.y < 0.5 ? - hw * worldDir : hw * worldDir;

					// add width to the box
					worldPos.xyz += worldFwd * hw;

					// endcaps
					if ( position.y > 1.0 || position.y < 0.0 ) {

						worldPos.xyz -= worldFwd * 2.0 * hw;

					}

				#endif

				// project the worldpos
				vec4 clip = projectionMatrix * worldPos;

				// shift the depth of the projected points so the line
				// segments overlap neatly
				vec3 clipPose = ( position.y < 0.5 ) ? ndcStart : ndcEnd;
				clip.z = clipPose.z * clip.w;

			#else

				vec2 offset = vec2( dir.y, - dir.x );
				// undo aspect ratio adjustment
				dir.x /= aspect;
				offset.x /= aspect;

				// sign flip
				if ( position.x < 0.0 ) offset *= - 1.0;

				// endcaps
				if ( position.y < 0.0 ) {

					offset += - dir;

				} else if ( position.y > 1.0 ) {

					offset += dir;

				}

				// adjust for linewidth
				offset *= linewidth;

				// adjust for clip-space to screen-space conversion // maybe resolution should be based on viewport ...
				offset /= resolution.y;

				// select end
				vec4 clip = ( position.y < 0.5 ) ? clipStart : clipEnd;

				// back to clip space
				offset *= clip.w;

				clip.xy += offset;

			#endif

			gl_Position = clip;

			vec4 mvPosition = ( position.y < 0.5 ) ? start : end; // this is an approximation

			#include <logdepthbuf_vertex>
			#include <clipping_planes_vertex>
			#include <fog_vertex>

		}
		`,fragmentShader:`
		uniform vec3 diffuse;
		uniform float opacity;
		uniform float linewidth;

		#ifdef USE_DASH

			uniform float dashOffset;
			uniform float dashSize;
			uniform float gapSize;

		#endif

		varying float vLineDistance;

		#ifdef WORLD_UNITS

			varying vec4 worldPos;
			varying vec3 worldStart;
			varying vec3 worldEnd;

			#ifdef USE_DASH

				varying vec2 vUv;

			#endif

		#else

			varying vec2 vUv;

		#endif

		#include <common>
		#include <color_pars_fragment>
		#include <fog_pars_fragment>
		#include <logdepthbuf_pars_fragment>
		#include <clipping_planes_pars_fragment>

		vec2 closestLineToLine(vec3 p1, vec3 p2, vec3 p3, vec3 p4) {

			float mua;
			float mub;

			vec3 p13 = p1 - p3;
			vec3 p43 = p4 - p3;

			vec3 p21 = p2 - p1;

			float d1343 = dot( p13, p43 );
			float d4321 = dot( p43, p21 );
			float d1321 = dot( p13, p21 );
			float d4343 = dot( p43, p43 );
			float d2121 = dot( p21, p21 );

			float denom = d2121 * d4343 - d4321 * d4321;

			float numer = d1343 * d4321 - d1321 * d4343;

			mua = numer / denom;
			mua = clamp( mua, 0.0, 1.0 );
			mub = ( d1343 + d4321 * ( mua ) ) / d4343;
			mub = clamp( mub, 0.0, 1.0 );

			return vec2( mua, mub );

		}

		void main() {

			float alpha = opacity;
			vec4 diffuseColor = vec4( diffuse, alpha );

			#include <clipping_planes_fragment>

			#ifdef USE_DASH

				if ( vUv.y < - 1.0 || vUv.y > 1.0 ) discard; // discard endcaps

				if ( mod( vLineDistance + dashOffset, dashSize + gapSize ) > dashSize ) discard; // todo - FIX

			#endif

			#ifdef WORLD_UNITS

				// Find the closest points on the view ray and the line segment
				vec3 rayEnd = normalize( worldPos.xyz ) * 1e5;
				vec3 lineDir = worldEnd - worldStart;
				vec2 params = closestLineToLine( worldStart, worldEnd, vec3( 0.0, 0.0, 0.0 ), rayEnd );

				vec3 p1 = worldStart + lineDir * params.x;
				vec3 p2 = rayEnd * params.y;
				vec3 delta = p1 - p2;
				float len = length( delta );
				float norm = len / linewidth;

				#ifndef USE_DASH

					#ifdef USE_ALPHA_TO_COVERAGE

						float dnorm = fwidth( norm );
						alpha = 1.0 - smoothstep( 0.5 - dnorm, 0.5 + dnorm, norm );

					#else

						if ( norm > 0.5 ) {

							discard;

						}

					#endif

				#endif

			#else

				#ifdef USE_ALPHA_TO_COVERAGE

					// artifacts appear on some hardware if a derivative is taken within a conditional
					float a = vUv.x;
					float b = ( vUv.y > 0.0 ) ? vUv.y - 1.0 : vUv.y + 1.0;
					float len2 = a * a + b * b;
					float dlen = fwidth( len2 );

					if ( abs( vUv.y ) > 1.0 ) {

						alpha = 1.0 - smoothstep( 1.0 - dlen, 1.0 + dlen, len2 );

					}

				#else

					if ( abs( vUv.y ) > 1.0 ) {

						float a = vUv.x;
						float b = ( vUv.y > 0.0 ) ? vUv.y - 1.0 : vUv.y + 1.0;
						float len2 = a * a + b * b;

						if ( len2 > 1.0 ) discard;

					}

				#endif

			#endif

			#include <logdepthbuf_fragment>
			#include <color_fragment>

			gl_FragColor = vec4( diffuseColor.rgb, alpha );

			#include <tonemapping_fragment>
			#include <colorspace_fragment>
			#include <fog_fragment>
			#include <premultiplied_alpha_fragment>

		}
		`};var q=class extends H{constructor(t){super({type:"LineMaterial",uniforms:V.clone(P.line.uniforms),vertexShader:P.line.vertexShader,fragmentShader:P.line.fragmentShader,clipping:!0}),this.isLineMaterial=!0,this.setValues(t)}get color(){return this.uniforms.diffuse.value}set color(t){this.uniforms.diffuse.value=t}get worldUnits(){return"WORLD_UNITS"in this.defines}set worldUnits(t){t===!0!==this.worldUnits&&(this.needsUpdate=!0),t===!0?this.defines.WORLD_UNITS="":delete this.defines.WORLD_UNITS}get linewidth(){return this.uniforms.linewidth.value}set linewidth(t){this.uniforms.linewidth&&(this.uniforms.linewidth.value=t)}get dashed(){return"USE_DASH"in this.defines}set dashed(t){t===!0!==this.dashed&&(this.needsUpdate=!0),t===!0?this.defines.USE_DASH="":delete this.defines.USE_DASH}get dashScale(){return this.uniforms.dashScale.value}set dashScale(t){this.uniforms.dashScale.value=t}get dashSize(){return this.uniforms.dashSize.value}set dashSize(t){this.uniforms.dashSize.value=t}get dashOffset(){return this.uniforms.dashOffset.value}set dashOffset(t){this.uniforms.dashOffset.value=t}get gapSize(){return this.uniforms.gapSize.value}set gapSize(t){this.uniforms.gapSize.value=t}get opacity(){return this.uniforms.opacity.value}set opacity(t){this.uniforms&&(this.uniforms.opacity.value=t)}get resolution(){return this.uniforms.resolution.value}set resolution(t){this.uniforms.resolution.value.copy(t)}get alphaToCoverage(){return"USE_ALPHA_TO_COVERAGE"in this.defines}set alphaToCoverage(t){this.defines&&(t===!0!==this.alphaToCoverage&&(this.needsUpdate=!0),t===!0?this.defines.USE_ALPHA_TO_COVERAGE="":delete this.defines.USE_ALPHA_TO_COVERAGE)}};var ct=new O,Ct=new a,Ut=new a,p=new O,h=new O,_=new O,ut=new a,pt=new mt,f=new _t,Tt=new a,it=new X,nt=new tt,E=new O,A,F;function Bt(r,t,e){return E.set(0,0,-t,1).applyMatrix4(r.projectionMatrix),E.multiplyScalar(1/E.w),E.x=F/e.width,E.y=F/e.height,E.applyMatrix4(r.projectionMatrixInverse),E.multiplyScalar(1/E.w),Math.abs(Math.max(E.x,E.y))}function Wt(r,t){let e=r.matrixWorld,i=r.geometry,n=i.attributes.instanceStart,o=i.attributes.instanceEnd,d=Math.min(i.instanceCount,n.count);for(let l=0,g=d;l<g;l++){f.start.fromBufferAttribute(n,l),f.end.fromBufferAttribute(o,l),f.applyMatrix4(e);let m=new a,v=new a;A.distanceSqToSegment(f.start,f.end,v,m),v.distanceTo(m)<F*.5&&t.push({point:v,pointOnLine:m,distance:A.origin.distanceTo(v),object:r,face:null,faceIndex:l,uv:null,uv1:null})}}function Rt(r,t,e){let i=t.projectionMatrix,o=r.material.resolution,d=r.matrixWorld,l=r.geometry,g=l.attributes.instanceStart,m=l.attributes.instanceEnd,v=Math.min(l.instanceCount,g.count),c=-t.near;A.at(1,_),_.w=1,_.applyMatrix4(t.matrixWorldInverse),_.applyMatrix4(i),_.multiplyScalar(1/_.w),_.x*=o.x/2,_.y*=o.y/2,_.z=0,ut.copy(_),pt.multiplyMatrices(t.matrixWorldInverse,d);for(let w=0,$=v;w<$;w++){if(p.fromBufferAttribute(g,w),h.fromBufferAttribute(m,w),p.w=1,h.w=1,p.applyMatrix4(pt),h.applyMatrix4(pt),p.z>c&&h.z>c)continue;if(p.z>c){let x=p.z-h.z,B=(p.z-c)/x;p.lerp(h,B)}else if(h.z>c){let x=h.z-p.z,B=(h.z-c)/x;h.lerp(p,B)}p.applyMatrix4(i),h.applyMatrix4(i),p.multiplyScalar(1/p.w),h.multiplyScalar(1/h.w),p.x*=o.x/2,p.y*=o.y/2,h.x*=o.x/2,h.y*=o.y/2,f.start.copy(p),f.start.z=0,f.end.copy(h),f.end.z=0;let u=f.closestPointToPointParameter(ut,!0);f.at(u,Tt);let y=I.lerp(p.z,h.z,u),S=y>=-1&&y<=1,T=ut.distanceTo(Tt)<F*.5;if(S&&T){f.start.fromBufferAttribute(g,w),f.end.fromBufferAttribute(m,w),f.start.applyMatrix4(d),f.end.applyMatrix4(d);let x=new a,B=new a;A.distanceSqToSegment(f.start,f.end,B,x),e.push({point:B,pointOnLine:x,distance:A.origin.distanceTo(B),object:r,face:null,faceIndex:w,uv:null,uv1:null})}}}var ot=class extends M{constructor(t=new k,e=new q({color:Math.random()*16777215})){super(t,e),this.isLineSegments2=!0,this.type="LineSegments2"}computeLineDistances(){let t=this.geometry,e=t.attributes.instanceStart,i=t.attributes.instanceEnd,n=new Float32Array(2*e.count);for(let d=0,l=0,g=e.count;d<g;d++,l+=2)Ct.fromBufferAttribute(e,d),Ut.fromBufferAttribute(i,d),n[l]=l===0?0:n[l-1],n[l+1]=n[l]+Ct.distanceTo(Ut);let o=new Y(n,2,1);return t.setAttribute("instanceDistanceStart",new z(o,1,0)),t.setAttribute("instanceDistanceEnd",new z(o,1,1)),this}raycast(t,e){let i=this.material.worldUnits,n=t.camera;if(n===null&&!i&&console.error('LineSegments2: "Raycaster.camera" needs to be set in order to raycast against LineSegments2 while worldUnits is set to false.'),i===!1&&(this.material.resolution.x===0||this.material.resolution.y===0))return;let o=t.params.Line2!==void 0&&t.params.Line2.threshold||0;A=t.ray;let d=this.matrixWorld,l=this.geometry,g=this.material;F=g.linewidth+o,l.boundingSphere===null&&l.computeBoundingSphere(),nt.copy(l.boundingSphere).applyMatrix4(d);let m;if(i)m=F*.5;else{let c=Math.max(n.near,nt.distanceToPoint(A.origin));m=Bt(n,c,g.resolution)}if(nt.radius+=m,A.intersectsSphere(nt)===!1)return;l.boundingBox===null&&l.computeBoundingBox(),it.copy(l.boundingBox).applyMatrix4(d);let v;if(i)v=F*.5;else{let c=Math.max(n.near,it.distanceToPoint(A.origin));v=Bt(n,c,g.resolution)}it.expandByScalar(v),A.intersectsBox(it)!==!1&&(i?Wt(this,e):Rt(this,n,e))}onBeforeRender(t){let e=this.material.uniforms;e&&e.resolution&&(t.getViewport(ct),this.material.uniforms.resolution.value.set(ct.z,ct.w))}};var N=class extends k{constructor(){super(),this.isLineGeometry=!0,this.type="LineGeometry"}setPositions(t){let e=t.length-3,i=new Float32Array(2*e);for(let n=0;n<e;n+=3)i[2*n]=t[n],i[2*n+1]=t[n+1],i[2*n+2]=t[n+2],i[2*n+3]=t[n+3],i[2*n+4]=t[n+4],i[2*n+5]=t[n+5];return super.setPositions(i),this}setColors(t){let e=t.length-3,i=new Float32Array(2*e);for(let n=0;n<e;n+=3)i[2*n]=t[n],i[2*n+1]=t[n+1],i[2*n+2]=t[n+2],i[2*n+3]=t[n+3],i[2*n+4]=t[n+4],i[2*n+5]=t[n+5];return super.setColors(i),this}setFromPoints(t){let e=t.length-1,i=new Float32Array(6*e);for(let n=0;n<e;n++)i[6*n]=t[n].x,i[6*n+1]=t[n].y,i[6*n+2]=t[n].z||0,i[6*n+3]=t[n+1].x,i[6*n+4]=t[n+1].y,i[6*n+5]=t[n+1].z||0;return super.setPositions(i),this}fromLine(t){let e=t.geometry;return this.setPositions(e.attributes.position.array),this}};var rt=class extends ot{constructor(t=new N,e=new q({color:Math.random()*16777215})){super(t,e),this.isLine2=!0,this.type="Line2"}};b.linee={linewidth:{value:1},color:{value:new L(16777215)},startPoint:{value:new a},endPoint:{value:new a}};P.linee={uniforms:V.merge([b.common,b.fog,b.linee]),vertexShader:`
		#include <common>
		#include <color_pars_vertex>
		#include <fog_pars_vertex>
		#include <logdepthbuf_pars_vertex>
		#include <clipping_planes_pars_vertex>

		uniform float linewidth;
		uniform vec3 startPoint;
		uniform vec3 endPoint;
		varying float vDistanceAlpha;

		attribute vec3 instanceStart;
		attribute vec3 instanceEnd;

		attribute vec3 instanceColorStart;
		attribute vec3 instanceColorEnd;

		varying vec4 worldPos;
		varying vec3 worldStart;
		varying vec3 worldEnd;

		void trimSegment( const in vec4 start, inout vec4 end ) {

			// trim end segment so it terminates between the camera plane and the near plane

			// conservative estimate of the near plane
			float a = projectionMatrix[ 2 ][ 2 ]; // 3nd entry in 3th column
			float b = projectionMatrix[ 3 ][ 2 ]; // 3nd entry in 4th column
			float nearEstimate = - 0.5 * b / a;

			float alpha = ( nearEstimate - start.z ) / ( end.z - start.z );

			end.xyz = mix( start.xyz, end.xyz, alpha );

		}

		void main() {

			#ifdef USE_COLOR

				vColor.xyz = ( position.y < 0.5 ) ? instanceColorStart : instanceColorEnd;

			#endif

			// camera space
			vec4 start = modelViewMatrix * vec4( instanceStart, 1.0 );
			vec4 end = modelViewMatrix * vec4( instanceEnd, 1.0 );


			worldStart = start.xyz;
			worldEnd = end.xyz;

			vec3 currentPosition = (position.y < 0.5) ? instanceStart : instanceEnd;
    	float distanceToStart = length(currentPosition - startPoint);
			float startAlpha = smoothstep(0.0, 0.8, distanceToStart);
    	float distanceToEnd = length(currentPosition - endPoint);
			float endAlpha = smoothstep(0.5, 2.0, distanceToEnd);
    	// Compute vDistanceAlpha using smoothstep
    	vDistanceAlpha = min(startAlpha, endAlpha);
			

			// special case for perspective projection, and segments that terminate either in, or behind, the camera plane
			// clearly the gpu firmware has a way of addressing this issue when projecting into ndc space
			// but we need to perform ndc-space calculations in the shader, so we must address this issue directly
			// perhaps there is a more elegant solution -- WestLangley

			bool perspective = ( projectionMatrix[ 2 ][ 3 ] == - 1.0 ); // 4th entry in the 3rd column

			if ( perspective ) {

				if ( start.z < 0.0 && end.z >= 0.0 ) {

					trimSegment( start, end );

				} else if ( end.z < 0.0 && start.z >= 0.0 ) {

					trimSegment( end, start );

				}

			}

			// clip space
			vec4 clipStart = projectionMatrix * start;
			vec4 clipEnd = projectionMatrix * end;

			// ndc space
			vec3 ndcStart = clipStart.xyz / clipStart.w;
			vec3 ndcEnd = clipEnd.xyz / clipEnd.w;

			// direction
			vec2 dir = ndcEnd.xy - ndcStart.xy;
			dir = normalize( dir );

			vec3 worldDir = normalize( end.xyz - start.xyz );
			vec3 tmpFwd = normalize( mix( start.xyz, end.xyz, 0.5 ) );
			vec3 worldUp = normalize( cross( worldDir, tmpFwd ) );
			vec3 worldFwd = cross( worldDir, worldUp );
			worldPos = position.y < 0.5 ? start: end;

			// height offset
			float hw = linewidth * 0.5;
			worldPos.xyz += position.x < 0.0 ? hw * worldUp : - hw * worldUp;

			// don't extend the line if we're rendering dashes because we
			// won't be rendering the endcaps

			// cap extension
			worldPos.xyz += position.y < 0.5 ? - hw * worldDir : hw * worldDir;

			// add width to the box
			worldPos.xyz += worldFwd * hw;

			// endcaps
			if ( position.y > 1.0 || position.y < 0.0 ) {

				worldPos.xyz -= worldFwd * 2.0 * hw;

			}


			// project the worldpos
			vec4 clip = projectionMatrix * worldPos;

			// shift the depth of the projected points so the line
			// segments overlap neatly
			vec3 clipPose = ( position.y < 0.5 ) ? ndcStart : ndcEnd;
			clip.z = clipPose.z * clip.w;

			gl_Position = clip;

			vec4 mvPosition = ( position.y < 0.5 ) ? start : end; // this is an approximation

			#include <logdepthbuf_vertex>
			#include <clipping_planes_vertex>
			#include <fog_vertex>

		}
		`,fragmentShader:`
		uniform float linewidth;

		varying vec4 worldPos;
		varying vec3 worldStart;
		varying vec3 worldEnd;
		varying float vDistanceAlpha;

		#include <common>
		#include <color_pars_fragment>
		#include <fog_pars_fragment>
		#include <logdepthbuf_pars_fragment>
		#include <clipping_planes_pars_fragment>

		vec2 closestLineToLine(vec3 p1, vec3 p2, vec3 p3, vec3 p4) {

			float mua;
			float mub;

			vec3 p13 = p1 - p3;
			vec3 p43 = p4 - p3;

			vec3 p21 = p2 - p1;

			float d1343 = dot( p13, p43 );
			float d4321 = dot( p43, p21 );
			float d1321 = dot( p13, p21 );
			float d4343 = dot( p43, p43 );
			float d2121 = dot( p21, p21 );

			float denom = d2121 * d4343 - d4321 * d4321;

			float numer = d1343 * d4321 - d1321 * d4343;

			mua = numer / denom;
			mua = clamp( mua, 0.0, 1.0 );
			mub = ( d1343 + d4321 * ( mua ) ) / d4343;
			mub = clamp( mub, 0.0, 1.0 );

			return vec2( mua, mub );

		}

		void main() {

			#include <clipping_planes_fragment>

			// Find the closest points on the view ray and the line segment
			vec3 rayEnd = normalize( worldPos.xyz ) * 1e5;
			vec3 lineDir = worldEnd - worldStart;
			vec2 params = closestLineToLine( worldStart, worldEnd, vec3( 0.0, 0.0, 0.0 ), rayEnd );

			vec3 p1 = worldStart + lineDir * params.x;
			vec3 p2 = rayEnd * params.y;
			vec3 delta = p1 - p2;
			float len = length( delta );
			float norm = len / linewidth;

			if ( norm > 0.5 ) {
				discard;
			}

			#include <logdepthbuf_fragment>

			gl_FragColor = vec4( 1.0, 1.0, 1.0, vDistanceAlpha );

			#include <tonemapping_fragment>
			#include <colorspace_fragment>
			#include <fog_fragment>
			#include <premultiplied_alpha_fragment>

		}
		`};var st=class extends H{constructor(t){super({type:"LineMaterial",uniforms:V.clone(P.linee.uniforms),vertexShader:P.linee.vertexShader,fragmentShader:P.linee.fragmentShader,clipping:!0}),this.isLineMaterial=!0,this._worldUnits=!0,this.setValues(t)}get color(){return this.uniforms.diffuse.value}set color(t){this.uniforms.diffuse.value=t}get linewidth(){return this.uniforms.linewidth.value}set linewidth(t){this.uniforms.linewidth&&(this.uniforms.linewidth.value=t)}get dashed(){return"USE_DASH"in this.defines}set dashed(t){t===!0!==this.dashed&&(this.needsUpdate=!0),t===!0?this.defines.USE_DASH="":delete this.defines.USE_DASH}get opacity(){return this.uniforms.opacity.value}set opacity(t){this.uniforms&&(this.uniforms.opacity.value=t)}get worldUnits(){return this._worldUnits}set worldUnits(t){this._worldUnits=!!t}};var Lt={valid:new L(16777215),invalid:new L(15549239)},Gt={valid:new a(1,1,1),invalid:new a(.5,.5,.5)},J=class extends C({},{rayGravity:{type:s.Float32,default:-.4},locomotor:{type:s.Object,default:void 0},inputProvider:{type:s.Object,default:void 0},microGestureControlsEnabled:{type:s.Boolean,default:!1}}){constructor(){super(...arguments),this.rayOrigin=new a,this.rayDirection=new a,this.targetValid=!1,this.teleportWasActive=!1}init(){this.locomotor=this.config.locomotor.value,this.inputProvider=W("TeleportSystem",this.config.inputProvider.value),this.markerMat=new yt,this.teleportMarker=new M(new xt(.12,.15).translate(0,0,.02),this.markerMat),this.scene.add(this.teleportMarker),this.markers=[];for(let i=0;i<20;i++)this.markers.push(new a(0,i,0));let t=new N().setFromPoints(this.markers),e=new st({color:16777215,linewidth:.01,worldUnits:!0,vertexColors:!0,alphaToCoverage:!1,transparent:!0});this.line=new rt(t,e),this.line.frustumCulled=!1,this.scene.add(this.line),this.line.visible=!1,this.teleportMarker.visible=!1}destroy(){this.teleportMarker.removeFromParent(),this.line.removeFromParent()}update(){let t=this.locomotor.hitTestTarget,e=this.locomotor.hitTestNormal;this.targetValid=t.visible&&e.y>.7;let i=this.input.xr.multiPointers.right.getRayBusy(),n=this.inputProvider.getTeleportActive(i,this.config.microGestureControlsEnabled.value);if(n&&(this.inputProvider.getTeleportRay(this.rayOrigin,this.rayDirection)||(n=!1)),n){this.teleportWasActive||(this.line.visible=!0,this.teleportMarker.visible=!0);let o=Math.max(this.player.position.y,this.teleportMarker.position.y);At(this.rayOrigin,this.rayDirection,o,this.config.rayGravity.value,this.markers,1),this.line.geometry.setFromPoints(this.markers),this.line.material.uniforms.startPoint.value.copy(this.markers[0]),this.line.material.uniforms.endPoint.value.copy(this.markers[this.markers.length-1]),this.locomotor.requestHitTest(this.rayOrigin,this.rayDirection),this.teleportMarker.position.lerp(t.position,.2),this.teleportMarker.quaternion.slerp(t.quaternion,.2),this.markerMat.color.lerp(this.targetValid?Lt.valid:Lt.invalid,.2),this.teleportMarker.scale.lerp(this.targetValid?Gt.valid:Gt.invalid,.2)}else this.teleportWasActive&&(this.targetValid&&this.inputProvider.getTeleportCommit(this.config.microGestureControlsEnabled.value)&&this.locomotor.teleport(this.teleportMarker.position),this.line.visible=!1,this.teleportMarker.visible=!1);this.teleportWasActive=n}};var K=class extends gt{constructor(t=1,e=1,i=2,n=4,o=1,d=32,l=1,g=!1,m=0,v=Math.PI*2){super();let c=i/2,w=[],$=Math.atan2(e-t,i);for(let u=0;u<=n;u++){let y=u/n,S=-Math.PI/2+y*(Math.PI/2+$),T=e-o+o*Math.cos(S),x=-c+o+o*Math.sin(S);w.push(new D(T,x))}for(let u=1;u<l;u++){let y=u/l,S=-c+o+y*(c-o-(-c+o)),T=I.lerp(e,t,y);w.push(new D(T,S))}for(let u=0;u<=n;u++){let y=u/n,S=$+y*(Math.PI/2),T=t-o+o*Math.cos(S),x=c-o+o*Math.sin(S);w.push(new D(T,x))}let at=new St(w,d,m,v);if(g)this.copy(at);else{let u=new dt(t-o,d,m,v);u.rotateX(-Math.PI/2),u.translate(0,c,0);let y=new dt(e-o,d,m,v);y.rotateX(Math.PI/2),y.translate(0,-c,0);let S=Et([at,u,y]);this.copy(S)}this.computeVertexNormals()}};var Ft=new a(1,1,1),j;(function(r){r[r.SnapTurn=1]="SnapTurn",r[r.SmoothTurn=2]="SmoothTurn"})(j||(j={}));var Q=class extends C({},{turningMethod:{type:s.Int8,default:j.SnapTurn},turningAngle:{type:s.Float32,default:45},turningSpeed:{type:s.Float32,default:180},microGestureControlsEnabled:{type:s.Boolean,default:!1},inputProvider:{type:s.Object,default:void 0}}){constructor(){super(...arguments),this.turnSignals=new vt,this.leftSignal=new M(new K(.004,.012,.022,4,.004).rotateZ(Math.PI/2)),this.rightSignal=new M(new K(.004,.012,.022,4,.004).rotateZ(-Math.PI/2)),this.playerHeadPosition=new a}init(){this.inputProvider=W("TurnSystem",this.config.inputProvider.value),this.turnSignals.add(this.leftSignal,this.rightSignal),this.leftSignal.position.set(-.015,.02,0),this.rightSignal.position.set(.055,.02,0),this.cleanupFuncs.push(this.config.turningMethod.subscribe(t=>{t===j.SmoothTurn?this.turnSignals.removeFromParent():this.player.raySpaces.right.add(this.turnSignals)}))}destroy(){super.destroy(),this.turnSignals.removeFromParent()}update(t){this.config.turningMethod.value===j.SmoothTurn?this.updateSmooth(t):this.updateSnap(t)}updateSmooth(t){let e=this.inputProvider.getTurnAxis(),i=this.config.turningSpeed.value/180*Math.PI;e!==0&&this.player.rotateY(-e*i*t)}updateSnap(t){let e=this.config.turningAngle.value/180*Math.PI,i=this.inputProvider.shouldShowTurnSignals(this.config.microGestureControlsEnabled.value);this.turnSignals.visible=i,i?(this.player.head.getWorldPosition(this.playerHeadPosition),this.turnSignals.lookAt(this.playerHeadPosition)):this.turnSignals.visible=!1;let n=this.inputProvider.getTurnLeftDown(this.config.microGestureControlsEnabled.value),o=this.inputProvider.getTurnRightDown(this.config.microGestureControlsEnabled.value);n?(this.player.rotateY(e),this.turnSignals.visible&&this.leftSignal.scale.setScalar(1.5)):o&&(this.player.rotateY(-e),this.turnSignals.visible&&this.rightSignal.scale.setScalar(1.5)),this.turnSignals.visible&&(this.leftSignal.scale.lerp(Ft,5*t),this.rightSignal.scale.lerp(Ft,5*t))}};var jt=class extends C({envs:{required:[G]}},{initialPlayerPosition:{type:s.Vec3,default:[0,0,0]},useWorker:{type:s.Boolean,default:!0},comfortAssist:{type:s.Float32,default:.5},slidingSpeed:{type:s.Float32,default:5},turningMethod:{type:s.Int8,default:j.SnapTurn},turningAngle:{type:s.Float32,default:45},turningSpeed:{type:s.Float32,default:180},rayGravity:{type:s.Float32,default:-.4},maxDropDistance:{type:s.Float32,default:5},jumpHeight:{type:s.Float32,default:1.5},jumpCooldown:{type:s.Float32,default:.1},enableJumping:{type:s.Boolean,default:!0},browserControls:{type:s.Object,default:!1}}){constructor(){super(...arguments),this.microGestureControlsEnabled=!1}setPlayerPosition(t){var e,i;(e=this.requestedPlayerPosition)!==null&&e!==void 0||(this.requestedPlayerPosition=new a),this.requestedPlayerPosition.copy(t),this.config.initialPlayerPosition.value=t.toArray(),this.player.position.copy(t),!((i=this.locomotor)===null||i===void 0)&&i.isInitialized()&&this.locomotor.teleport(t)}init(){this.player.position.fromArray(this.config.initialPlayerPosition.value),this.cleanupFuncs.push(this.world.onAuthoredPlayerPosition(t=>{this.setPlayerPosition(t)})),this.inputProvider=new Z(this.world),this.inputProvider.enableBrowserControls(this.config.browserControls.value),this.world.registerSystem(Q,{configData:{turningMethod:this.config.turningMethod.value,turningAngle:this.config.turningAngle.value,turningSpeed:this.config.turningSpeed.value,microGestureControlsEnabled:!1,inputProvider:this.inputProvider}}),this.turnSystem=this.world.getSystem(Q),this.initLocomotor().then(()=>{this.cleanupFuncs.push(this.config.rayGravity.subscribe(t=>{this.locomotor.updateConfig({rayGravity:t}),this.teleportSystem&&(this.teleportSystem.config.rayGravity.value=t)}),this.config.slidingSpeed.subscribe(t=>{this.slideSystem&&(this.slideSystem.config.maxSpeed.value=t)}),this.config.comfortAssist.subscribe(t=>{this.slideSystem&&(this.slideSystem.config.comfortAssist.value=t)}),this.config.turningMethod.subscribe(t=>{this.turnSystem.config.turningMethod.value=t}),this.config.turningAngle.subscribe(t=>{this.turnSystem.config.turningAngle.value=t}),this.config.turningSpeed.subscribe(t=>{this.turnSystem.config.turningSpeed.value=t}),this.config.maxDropDistance.subscribe(t=>{this.locomotor.updateConfig({maxDropDistance:t})}),this.config.jumpHeight.subscribe(t=>{this.locomotor.updateConfig({jumpHeight:t})}),this.config.jumpCooldown.subscribe(t=>{this.locomotor.updateConfig({jumpCooldown:t})}),this.config.enableJumping.subscribe(t=>{this.slideSystem&&(this.slideSystem.config.enableJumping.value=t)}))}),this.cleanupFuncs.push(this.queries.envs.subscribe("qualify",t=>{this.addEnvironmentToEngine(t)}),this.queries.envs.subscribe("disqualify",t=>{this.removeEnvironmentFromEngine(t)}))}async initLocomotor(){var t,e;let i={initialPlayerPosition:(e=(t=this.requestedPlayerPosition)===null||t===void 0?void 0:t.clone())!==null&&e!==void 0?e:new a().fromArray(this.config.initialPlayerPosition.value),rayGravity:this.config.rayGravity.value,maxDropDistance:this.config.maxDropDistance.value,jumpHeight:this.config.jumpHeight.value,jumpCooldown:this.config.jumpCooldown.value,useWorker:this.config.useWorker.value};this.locomotor=new Mt(i),await this.locomotor.initialize(),this.requestedPlayerPosition!=null&&(this.locomotor.teleport(this.requestedPlayerPosition),this.player.position.copy(this.requestedPlayerPosition)),this.world.registerSystem(J,{configData:{rayGravity:this.config.rayGravity.value,locomotor:this.locomotor,inputProvider:this.inputProvider,microGestureControlsEnabled:!1}}),this.world.registerSystem(R,{configData:{maxSpeed:this.config.slidingSpeed.value,comfortAssist:this.config.comfortAssist.value,enableJumping:this.config.enableJumping.value,locomotor:this.locomotor,inputProvider:this.inputProvider}}),this.teleportSystem=this.world.getSystem(J),this.slideSystem=this.world.getSystem(R);for(let n of this.queries.envs.entities)this.addEnvironmentToEngine(n)}addEnvironmentToEngine(t){var e;if(!(!((e=this.locomotor)===null||e===void 0)&&e.isInitialized())||t.getValue(G,"_initialized"))return;let i=t.object3D;if(!i?.isObject3D)return;let n=t.getValue(G,"type");if(n!==null)try{let o=this.locomotor.addEnvironment(i,n);t.setValue(G,"_envHandle",o),t.setValue(G,"_initialized",!0)}catch(o){console.error("Failed to add environment to locomotion engine:",o)}}removeEnvironmentFromEngine(t){if(!this.locomotor)return;let e=t.getValue(G,"_envHandle");e!==0&&e!==null&&this.locomotor.removeEnvironment(e)}update(t){if(this.locomotor&&(this.locomotor.updateKinematicEnvironments(),this.locomotor.update(t),this.player.position.copy(this.locomotor.position),this.input.xr.isPrimary("hand","right"))){let e=this.input.xr.gamepads.right;e&&(e.getButtonDownByIdx(7)?this.microGestureControlsEnabled||(this.microGestureControlsEnabled=!0,this.turnSystem&&(this.turnSystem.config.microGestureControlsEnabled.value=!0),this.teleportSystem&&(this.teleportSystem.config.microGestureControlsEnabled.value=!0)):e.getButtonDownByIdx(8)&&this.microGestureControlsEnabled&&(this.microGestureControlsEnabled=!1,this.turnSystem&&(this.turnSystem.config.microGestureControlsEnabled.value=!1),this.teleportSystem&&(this.teleportSystem.config.microGestureControlsEnabled.value=!1)))}}destroy(){super.destroy(),this.locomotor&&this.locomotor.terminate(),this.world.unregisterSystem(Q),this.teleportSystem&&this.world.unregisterSystem(J),this.slideSystem&&this.world.unregisterSystem(R)}};export{Z as a,W as b,R as c,J as d,j as e,Q as f,jt as g};
