---
id: diseno-compuesto-central
titulo: Diseño compuesto central
titulo_en: Central composite design
alias:
  - DCC
  - diseño de Box-Wilson
  - CCD
modulo: 5
submodulo: '5.2'
orden: 19
nivel: avanzado
prerrequisitos:
  - metodologia-de-superficie-de-respuesta
relaciones:
  - tipo: relacionado
    id: disenos-factoriales
etiquetas:
  - modelos de segundo orden
  - rotabilidad
  - superficie de respuesta
  - puntos axiales
resumen: >
  Diseño para ajustar modelos cuadráticos que combina un factorial de dos niveles, puntos axiales sobre
  los ejes y réplicas del centro. La distancia axial controla cómo se reparte la precisión de las
  predicciones en la región.
formula: 'N = 2^k + 2k + n_c, \qquad \alpha_{\text{rotable}} = (2^k)^{1/4}'
visualizacion:
  componente: ResponseSurface
  parametros:
    modo: compuesto-central
    alfa: 1.414
    centros: 5
    factores: [Temperatura codificada, Presión codificada]
referencias:
  - clave: montgomery-doe
    capitulo: '11'
publicado: true
---

## Intuición

Un factorial de dos niveles solo prueba cada factor en un valor bajo y uno alto, así que no puede ver curvatura: con dos puntos por eje, cualquier curva parece una recta. Para estimar un modelo cuadrático hacen falta al menos tres niveles por factor. Un factorial completo de tres niveles con dos factores tiene 9 corridas, pero con cinco factores serían 243.

El **diseño compuesto central** consigue la curvatura de forma más económica. Parte del factorial de dos niveles (las esquinas del cuadrado), agrega dos puntos sobre cada eje a una distancia $\alpha$ del centro (los puntos axiales) y repite varias veces el punto central. Las esquinas estiman pendientes e interacciones; los puntos axiales, junto con el centro, estiman la curvatura de cada factor; y las réplicas del centro dan una estimación del error puro. Además, como el factorial suele ser el diseño de primer orden que ya se corrió, el diseño se completa por etapas: solo se agregan los puntos axiales y algunos centros.

## Definición

:::definicion[Diseño compuesto central]
Para $k$ factores en unidades codificadas, el **diseño compuesto central** está formado por:

- $2^k$ puntos **factoriales** con coordenadas $\pm 1$ (o una fracción de resolución V);
- $2k$ puntos **axiales** en $(\pm\alpha, 0, \dots, 0), \dots, (0, \dots, 0, \pm\alpha)$;
- $n_c$ puntos **centrales** en el origen.

El total de corridas es $N = 2^k + 2k + n_c$, suficiente para estimar el modelo de segundo orden con $1 + 2k + k(k-1)/2$ coeficientes.
:::

La distancia $\alpha$ se elige según el objetivo. Con $\alpha = (2^k)^{1/4}$ el diseño es **rotable**: la varianza de la predicción $\operatorname{Var}(\hat{y}(\mathbf{x}))$ depende solo de la distancia de $\mathbf{x}$ al centro, no de la dirección. Para dos factores, $\alpha = \sqrt{2} \approx 1.414$ y todos los puntos no centrales quedan sobre un círculo. Con $\alpha = 1$ los puntos axiales caen en las caras del cuadrado (diseño centrado en las caras), útil cuando los factores no pueden salir del rango $[-1, 1]$.

:::nota[Qué significa cada símbolo]
- $k$: número de factores.
- $2^k$: puntos factoriales; $2k$: puntos axiales; $n_c$: réplicas del centro.
- $N$: total de corridas.
- $\alpha$: distancia de los puntos axiales al centro, en unidades codificadas.
- $\operatorname{Var}(\hat{y}(\mathbf{x}))$: varianza de la respuesta predicha en el punto $\mathbf{x}$.
:::

## Cómo usar la visualización

El plano muestra dos factores en unidades codificadas; el cuadrado punteado marca el rango del factorial y el círculo punteado el radio $\sqrt{2}$. Al reproducir aparecen los puntos factoriales (azules), los axiales (verdes) y las réplicas del centro (rojas, ligeramente desplazadas para que se distingan). Al final, el sombreado muestra la varianza escalada de la predicción del modelo cuadrático, en escala logarítmica: más claro es más preciso.

Experimentos sugeridos:

- Con $\alpha = 1.414$ las curvas de nivel de la varianza son círculos: el diseño es rotable.
- Lleva $\alpha$ a 1 y observa que las curvas se deforman en cuadrados: la precisión ya no es igual en todas las direcciones.
- Baja las réplicas del centro a 1 y observa que la varianza en el centro aumenta.

## Ejemplo

Con $k = 2$ factores, $\alpha = \sqrt{2}$ y $n_c = 5$:

1. Puntos factoriales: $(-1,-1)$, $(1,-1)$, $(-1,1)$, $(1,1)$.
2. Puntos axiales: $(-1.414, 0)$, $(1.414, 0)$, $(0, -1.414)$, $(0, 1.414)$.
3. Centro: $(0, 0)$ cinco veces.
4. Total: $N = 4 + 4 + 5 = 13$ corridas para estimar 6 coeficientes ($b_0$, $b_1$, $b_2$, $b_{11}$, $b_{22}$, $b_{12}$).
5. Si la temperatura codificada 0 corresponde a 160 °C y una unidad a 10 °C, los niveles reales de temperatura son 145.9, 150, 160, 170 y 174.1 °C.

:::figura[Diseño centrado en las caras: con α = 1 todos los puntos quedan dentro del cuadrado, a cambio de perder la rotabilidad.]{componente="ResponseSurface"}
```yaml
modo: compuesto-central
alfa: 1
centros: 3
factores: [Velocidad codificada, Avance codificado]
```
:::

## Propiedades

- **Estima el modelo cuadrático completo** con muchas menos corridas que un factorial de tres niveles cuando $k$ es grande.
- **Se construye por etapas:** el factorial con centros sirve primero para el modelo plano y la prueba de curvatura.
- **La rotabilidad** ($\alpha = (2^k)^{1/4}$) iguala la precisión en todas las direcciones a la misma distancia del centro.
- **Las réplicas del centro** estabilizan la varianza de predicción en la zona central y dan grados de libertad para el error puro.

:::figura[Propiedad de las réplicas del centro: con una sola corrida central, la varianza de predicción cerca del centro es mucho mayor que en el diseño con cinco.]{componente="ResponseSurface"}
```yaml
modo: compuesto-central
alfa: 1.414
centros: 1
factores: [Temperatura codificada, Presión codificada]
```
:::

## Errores comunes

- **Usar puntos axiales fuera de la región factible** sin comprobarlo: con $\alpha > 1$, los niveles reales salen del rango del factorial.
- **Correr el diseño en el orden de construcción** (primero esquinas, luego ejes): si el proceso deriva con el tiempo, la deriva se confunde con la curvatura; las corridas se aleatorizan o se separan en bloques.
- **Omitir las réplicas del centro**, quedándose sin estimación del error puro ni de la falta de ajuste.

:::figura[Error de los puntos axiales fuera de la región factible: con α = 2, los puntos axiales quedan al doble de distancia del centro que los lados del cuadrado. Si el rango del factorial ya era el máximo seguro del proceso, esas corridas no se pueden hacer.]{componente="ResponseSurface"}
```yaml
modo: compuesto-central
alfa: 2
centros: 5
factores: [Temperatura codificada, Presión codificada]
```
:::

## Conexiones

El diseño compuesto central es la herramienta habitual de la [[metodologia-de-superficie-de-respuesta]] para la fase de segundo orden, y su parte factorial es un [[disenos-factoriales|diseño factorial]] $2^k$. Cuando la región o el modelo no se ajustan a su forma, se recurre a diseños óptimos. Su análisis es una regresión por mínimos cuadrados del modelo cuadrático.

## Formulario

:::formula[Número de corridas]
$$
N = 2^k + 2k + n_c
$$

- $N$: número total de corridas.
- $k$: factores; $2^k$: esquinas del factorial; $2k$: puntos axiales; $n_c$: réplicas del centro.
:::

:::formula[Distancia axial rotable]
$$
\alpha_{\text{rotable}} = (2^k)^{1/4}
$$

- $\alpha_{\text{rotable}}$: distancia de los puntos axiales al centro, en unidades codificadas, que hace el diseño rotable.
- $k$: número de factores. Para $k = 2$ vale $\sqrt{2}$; para $k = 3$, $1.682$.
:::

:::formula[Coeficientes del modelo de segundo orden]
$$
p = 1 + 2k + \frac{k(k-1)}{2}
$$

- $p$: número de coeficientes; $k$: número de factores.
- Los sumandos son la ordenada, $k$ pendientes, $k$ curvaturas y $k(k-1)/2$ interacciones.
:::

:::formula[Varianza escalada de predicción]
$$
\frac{N \operatorname{Var}(\hat{y}(\mathbf{x}))}{\sigma^2} = N\,\mathbf{f}(\mathbf{x})^\top(\mathbf{X}^\top\mathbf{X})^{-1}\mathbf{f}(\mathbf{x})
$$

- $N$: número de corridas; $\hat{y}(\mathbf{x})$: respuesta predicha en el punto $\mathbf{x}$.
- $\operatorname{Var}$: varianza; $\sigma^2$: varianza del error.
- $\mathbf{f}(\mathbf{x})$: vector de términos del modelo en el punto $\mathbf{x}$.
- $\mathbf{X}$: matriz del modelo del diseño; $\top$: transpuesta; $^{-1}$: inversa.
:::
