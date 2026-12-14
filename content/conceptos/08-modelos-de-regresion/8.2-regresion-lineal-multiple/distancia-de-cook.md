---
id: distancia-de-cook
titulo: Distancia de Cook
titulo_en: Cook's distance
alias:
  - D de Cook
  - estadístico de Cook
modulo: 8
submodulo: '8.2'
orden: 26
nivel: intermedio
prerrequisitos:
  - apalancamiento
  - residuos
relaciones:
  - tipo: relacionado
    id: graficos-de-diagnostico-de-residuos
etiquetas:
  - diagnóstico
  - observaciones influyentes
  - eliminación de casos
  - valores atípicos
resumen: >
  Mide cuánto cambian todos los valores ajustados al quitar una observación; combina el residuo estandarizado
  con el apalancamiento y señala los puntos que por sí solos mueven el ajuste.
formula: 'D_i = \frac{r_i^2}{p}\cdot\frac{h_{ii}}{1 - h_{ii}}'
visualizacion:
  componente: RegressionPlayground
  parametros:
    modo: cook
    valores:
      posicion: 3
      n: 20
referencias:
  - clave: james-isl
    capitulo: '3.3'
  - clave: hastie-esl
publicado: true
---

## Intuición

Un hospital ajusta la presión arterial sistólica contra la edad con veinte pacientes adultos y un paciente de edad muy superior cuya presión resultó mucho más baja de lo que la tendencia predice. La pregunta práctica es si las conclusiones dependen de ese único paciente. La manera más directa de responderla es quitarlo, volver a ajustar y medir cuánto se movió la recta.

La **distancia de Cook** hace exactamente eso, pero de una vez para todas las observaciones y sin reajustar: resume en un número cuánto cambian todos los valores ajustados cuando se elimina el punto $i$. Para que ese cambio sea grande hacen falta dos cosas a la vez: que el punto esté lejos de la recta (residuo grande) y que tenga palanca para moverla (apalancamiento alto). Un paciente de edad típica con presión rara, o uno de edad extrema con presión sobre la tendencia, mueven poco el ajuste; el que combina ambas cosas lo arrastra.

## Definición

Sea $\hat{\mathbf{y}}$ el vector de valores ajustados con todas las observaciones y $\hat{\mathbf{y}}_{(i)}$ el que resulta de ajustar sin la observación $i$. La **distancia de Cook** es

$$D_i = \frac{\lVert \hat{\mathbf{y}} - \hat{\mathbf{y}}_{(i)} \rVert^2}{p\,s^2},$$

donde $p$ es el número de coeficientes, el intercepto incluido, y $s^2$ es la varianza residual estimada con todas las observaciones. Sin reajustar, se calcula como

$$D_i = \frac{r_i^2}{p}\cdot\frac{h_{ii}}{1 - h_{ii}},$$

donde $h_{ii}$ es el apalancamiento de la observación $i$ y $r_i = e_i / (s\sqrt{1 - h_{ii}})$ es su residuo estandarizado, con $e_i$ el residuo ordinario. Equivalentemente, $D_i$ mide la distancia entre $\hat{\boldsymbol\beta}$ y $\hat{\boldsymbol\beta}_{(i)}$ en la métrica de $\mathbf{X}^\top\mathbf{X}$.

Reglas prácticas comunes: revisar las observaciones con $D_i > 4/n$, donde $n$ es el número de observaciones, y considerar muy influyentes las que tienen $D_i > 1$ o $D_i$ mayor que la mediana de una $F_{p,\,n-p}$.

## Cómo usar la visualización

El panel izquierdo muestra los pacientes y una observación móvil arrastrable; la recta continua usa todos los datos y la punteada omite la móvil, de modo que la separación entre ambas es lo que $D_i$ mide. El panel derecho tiene una barra por observación con su distancia de Cook y la línea del umbral $4/n$. La reproducción desliza la observación móvil desde el centro hasta la posición elegida, y la fórmula de arriba se actualiza con sus números.

Elige la posición lejana sobre la recta y observa que la barra queda baja. Elige la posición lejana y fuera de la recta y observa cómo la barra se dispara. Arrastra el punto lejano hacia la recta y observa que $D_i$ cae aunque el apalancamiento siga alto.

## Ejemplo

En una regresión con $p = 2$ coeficientes y $n = 21$ pacientes, el paciente de mayor edad tiene apalancamiento $h = 0.40$ y residuo estandarizado $r = -3$.

1. Factor de residuo: $r^2/p = 9/2 = 4.5$.
2. Factor de apalancamiento: $h/(1 - h) = 0.40/0.60 = 0.667$.
3. Distancia: $D = 4.5 \times 0.667 = 3.0$.
4. Umbral $4/n = 4/21 = 0.19$; también $D > 1$. El paciente es muy influyente.
5. Un paciente de edad típica con el mismo residuo, $h = 0.05$, tendría $D = 4.5 \times 0.05/0.95 = 0.24$, apenas por encima del umbral.

:::figura[Lejos en x y fuera de la recta: la observación móvil tiene D = 9.91; la pendiente pasa de 1.87 sin ella a 0.97 con ella.]{componente="RegressionPlayground"}
```yaml
modo: cook
valores:
  posicion: 3
  n: 12
```
:::

## Propiedades

- **Producto de dos factores:** $D_i$ crece con el residuo al cuadrado y con $h_{ii}/(1 - h_{ii})$; si cualquiera de los dos es chico, $D_i$ es chico.
- **Mide el cambio de todo el ajuste:** no solo de un coeficiente o de un valor ajustado, sino del vector completo $\hat{\mathbf{y}}$.
- **Contornos en el gráfico de residuos contra apalancamiento:** los puntos con $D_i = c$ forman las curvas $r = \pm\sqrt{c\,p\,(1 - h)/h}$, que los diagnósticos estándar dibujan para $c = 0.5$ y $c = 1$.
- **Efecto de enmascaramiento:** dos puntos influyentes juntos pueden ocultarse mutuamente, porque al quitar uno el otro sigue sosteniendo el ajuste.

:::figura[Palanca sin influencia: la observación lejana en x pero sobre la recta tiene D = 0, por debajo del umbral 0.19, aunque su apalancamiento sea el más alto: quitarla no mueve la recta.]{componente="RegressionPlayground"}
```yaml
modo: cook
valores:
  posicion: 1
  n: 20
```
:::

## Errores comunes

- **Eliminar automáticamente los puntos con $D_i$ grande.** La distancia señala qué revisar, no qué borrar; el punto puede ser un error de captura o el dato más informativo del estudio.
- **Tomar los umbrales como pruebas formales.** $4/n$ y $1$ son convenciones; lo útil es comparar las barras entre sí.
- **Pensar que un residuo grande basta.** Con apalancamiento bajo, el punto mueve poco la recta.

:::figura[Residuo grande sin palanca: la observación en el centro y 12 unidades arriba tiene D = 0.33; mueve sobre todo el intercepto y la pendiente queda en 1.70.]{componente="RegressionPlayground"}
```yaml
modo: cook
valores:
  posicion: 2
  n: 20
```
:::

## Conexiones

La distancia de Cook combina el [[apalancamiento]] con el residuo estandarizado de los [[residuos]], y aparece como contornos en los [[graficos-de-diagnostico-de-residuos]]. Las medidas [[dffits-y-dfbetas]] desagregan el mismo cambio por valor ajustado y por coeficiente, y los [[residuos-estudentizados]] sustituyen $s$ por la estimación sin el punto.

## Formulario

:::formula[Distancia de Cook por eliminación]
$$
D_i = \frac{\lVert \hat{\mathbf{y}} - \hat{\mathbf{y}}_{(i)} \rVert^2}{p\,s^2}
$$

- $\hat{\mathbf{y}}$: valores ajustados con todas las observaciones.
- $\hat{\mathbf{y}}_{(i)}$: valores ajustados sin la observación $i$.
- $p$: número de coeficientes, el intercepto incluido.
- $s^2$: varianza residual estimada con todas las observaciones.
:::

:::formula[Distancia de Cook en forma cerrada]
$$
D_i = \frac{r_i^2}{p}\cdot\frac{h_{ii}}{1 - h_{ii}}
$$

- $r_i$: residuo estandarizado de la observación $i$.
- $h_{ii}$: apalancamiento de la observación $i$.
- $p$: número de coeficientes.
:::

:::formula[Residuo estandarizado]
$$
r_i = \frac{e_i}{s\sqrt{1 - h_{ii}}}
$$

- $e_i$: residuo ordinario de la observación $i$.
- $s$: desviación residual estimada.
- $h_{ii}$: apalancamiento de la observación $i$.
:::

:::formula[Contorno de Cook]
$$
r = \pm\sqrt{\frac{c\,p\,(1 - h)}{h}}
$$

- $c$: nivel de la distancia de Cook del contorno.
- $p$: número de coeficientes.
- $h$: apalancamiento.
- $r$: residuo estandarizado sobre el contorno.
:::
