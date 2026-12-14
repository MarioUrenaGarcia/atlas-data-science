---
id: graficos-de-diagnostico-de-residuos
titulo: Gráficos de diagnóstico de residuos
titulo_en: Residual diagnostic plots
alias:
  - gráficos de residuos
  - diagnóstico de regresión
  - gráfico escala-ubicación
  - residuos contra apalancamiento
modulo: 8
submodulo: '8.2'
orden: 24
nivel: intermedio
prerrequisitos:
  - heterocedasticidad
  - normalidad-de-los-residuos
  - matriz-sombrero
etiquetas:
  - diagnóstico
  - residuos
  - gráfico cuantil-cuantil
  - influencia
  - supuestos
resumen: >
  Cuatro gráficos de los residuos (contra los ajustados, cuantil-cuantil, escala-ubicación y contra el
  apalancamiento) revisan de un vistazo linealidad, normalidad, varianza constante y puntos influyentes.
formula: 'D_i = \frac{r_i^2}{p}\cdot\frac{h_i}{1 - h_i}'
visualizacion:
  componente: RegressionPlayground
  parametros:
    modo: diagnostico
    problema: curvatura
    valores:
      n: 60
    casos:
      - nombre: 'Relación curva'
        descripcion: 'Una relación curva ajustada con recta deja un arco en el gráfico de residuos contra ajustados.'
        valores: {n: 60}
      - nombre: 'Pocos datos'
        descripcion: 'Con 20 observaciones los patrones son más difíciles de distinguir del azar.'
        valores: {n: 20}
      - nombre: 'Muchos datos'
        descripcion: 'Con 200 observaciones los patrones se ven con claridad.'
        valores: {n: 200}
referencias:
  - clave: james-isl
    capitulo: '3.3'
  - clave: hastie-esl
publicado: true
---

## Intuición

Una regresión puede tener una $R^2$ alta y aun así estar mal planteada: la relación puede ser curva, la varianza puede crecer, los errores pueden tener colas pesadas o un solo punto puede estar moviendo toda la recta. Ninguno de esos problemas aparece en la tabla de coeficientes, pero todos dejan huella en los residuos.

En lugar de una prueba para cada supuesto, la práctica habitual es mirar cuatro gráficos juntos. Cada uno está diseñado para que un problema se vea como un patrón reconocible: un arco, un embudo, una S, un punto lejano. Si los cuatro se ven como nubes sin forma, el modelo no muestra problemas evidentes.

Como los cuatro gráficos usan las mismas observaciones, conviene enlazarlos: un punto que llama la atención en uno se busca en los demás. Un residuo grande con poco apalancamiento preocupa menos que uno moderado con mucho apalancamiento.

## Definición

Para una regresión ajustada con valores $\hat{y}_i$, residuos $e_i$, apalancamientos $h_i$ y residuos estandarizados $r_i = e_i / \big(s\sqrt{1 - h_i}\big)$, donde $s$ es la desviación estándar residual, los cuatro gráficos son:

1. **Residuos contra ajustados**, $e_i$ contra $\hat{y}_i$: revisa linealidad. Debe verse una banda horizontal alrededor de cero; un arco indica una relación no lineal omitida.
2. **Cuantil-cuantil normal**, $r_i$ ordenados contra cuantiles normales: revisa normalidad. Los puntos deben seguir la diagonal.
3. **Escala-ubicación**, $\sqrt{|r_i|}$ contra $\hat{y}_i$: revisa varianza constante. La tendencia debe ser horizontal; si sube, la varianza crece con la media.
4. **Residuos contra apalancamiento**, $r_i$ contra $h_i$, con contornos de la distancia de Cook: revisa observaciones influyentes. Los puntos fuera de los contornos de 0.5 o 1 merecen atención.

La **distancia de Cook** combina residuo y apalancamiento:

$$D_i = \frac{r_i^2}{p}\cdot\frac{h_i}{1 - h_i},$$

donde $p$ es el número de coeficientes. Mide cuánto cambiarían todos los valores ajustados si se quitara la observación $i$.

## Cómo usar la visualización

Los cuatro paneles muestran los mismos datos: residuos contra ajustados, gráfico cuantil-cuantil, escala-ubicación y residuos estandarizados contra apalancamiento con los contornos de Cook en 0.5 y 1. La línea verde de los paneles 1 y 3 es una media móvil que sigue la tendencia. El selector planta un problema en los datos. La reproducción recorre las observaciones de la más a la menos influyente y resalta la actual en los cuatro paneles; también se puede hacer clic en un punto. El panel de lecturas da su residuo, su apalancamiento y su distancia de Cook.

Recorre los cinco problemas y aprende qué panel delata a cada uno. Con el punto atípico, observa dónde cae en cada panel.

## Ejemplo

En una regresión simple ($p = 2$) con 30 observaciones, dos puntos llaman la atención:

1. El punto A tiene residuo estandarizado $r = 2.5$ y apalancamiento $h = 0.05$, un valor de $x$ común.
2. Su distancia de Cook es $D = \frac{2.5^2}{2}\cdot\frac{0.05}{0.95} = 3.125 \times 0.0526 = 0.16$: residuo grande, pero poca influencia.
3. El punto B tiene $r = 2$ y $h = 0.5$, un valor de $x$ lejano.
4. Su distancia es $D = \frac{4}{2}\cdot\frac{0.5}{0.5} = 2$: está más allá del contorno de 1 y por sí solo mueve la recta.
5. Conclusión: B se revisa primero, aunque su residuo sea menor que el de A.

:::figura[Sin problemas: con datos que cumplen los supuestos, los cuatro paneles son nubes sin forma y la mayor distancia de Cook es 0.18, lejos del contorno de 0.5.]{componente="RegressionPlayground"}
```yaml
modo: diagnostico
problema: ninguno
valores:
  n: 60
```
:::

## Propiedades

- **Residuos contra ajustados:** detecta no linealidad y, en segundo plano, varianza no constante.
- **Escala-ubicación:** al usar $\sqrt{|r_i|}$, hace más visible el cambio de dispersión que el panel 1.
- **Cuantil-cuantil:** detecta asimetría, colas pesadas y residuos extremos aislados.
- **Residuos contra apalancamiento:** separa los puntos atípicos en $y$ (residuo grande) de los atípicos en $x$ (apalancamiento alto) y señala los que combinan ambos.
- **Con varios predictores:** los mismos gráficos se aplican; además se grafican los residuos contra cada predictor.

:::figura[Varianza creciente: el panel de escala-ubicación muestra una tendencia ascendente y los residuos se abren en embudo en el primer panel.]{componente="RegressionPlayground"}
```yaml
modo: diagnostico
problema: heterocedasticidad
valores:
  n: 80
```
:::

## Errores comunes

- **Graficar residuos contra $y$ observada.** Los residuos están correlacionados con $y$ por construcción; se grafican contra $\hat{y}$.
- **Buscar normalidad perfecta en el gráfico QQ.** Con pocos datos, desviaciones moderadas son normales; importan los patrones sistemáticos.
- **Eliminar automáticamente los puntos fuera de los contornos de Cook.** Hay que entender por qué son influyentes: pueden ser errores de captura o la información más valiosa.
- **Mirar un solo gráfico.** Cada problema se ve mejor en un panel distinto.

:::figura[Un punto atípico con apalancamiento: la observación lejana en x queda fuera del contorno de Cook de 1, con distancia 5.47 y apalancamiento 0.25, y residuo estandarizado -5.71.]{componente="RegressionPlayground"}
```yaml
modo: diagnostico
problema: atipico
valores:
  n: 60
```
:::

## Conexiones

Los gráficos reúnen los diagnósticos de [[heterocedasticidad]], [[normalidad-de-los-residuos]] y linealidad de los [[supuestos-del-modelo-lineal]] usando los [[residuos]]. El cuarto panel usa los apalancamientos de la [[matriz-sombrero]]. Con datos en el tiempo se agrega la gráfica de residuos en orden temporal para la [[autocorrelacion-de-los-residuos]].

## Formulario

:::formula[Residuo estandarizado]
$$
r_i = \frac{e_i}{s\sqrt{1 - h_i}}
$$

- $e_i$: residuo de la observación $i$.
- $s$: desviación estándar residual.
- $h_i$: apalancamiento de la observación $i$.
:::

:::formula[Distancia de Cook]
$$
D_i = \frac{r_i^2}{p}\cdot\frac{h_i}{1 - h_i}
$$

- $D_i$: distancia de Cook de la observación $i$.
- $r_i$: residuo estandarizado.
- $p$: número de coeficientes del modelo.
- $h_i$: apalancamiento.
:::

:::formula[Contorno de Cook en el panel de apalancamiento]
$$
r = \pm\sqrt{\frac{D\,p\,(1 - h)}{h}}
$$

- $D$: nivel del contorno, usualmente 0.5 o 1.
- $h$: apalancamiento en el eje horizontal.
- $r$: residuo estandarizado donde la distancia de Cook vale $D$.
:::
