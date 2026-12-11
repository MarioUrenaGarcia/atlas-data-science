---
id: f1-y-f-beta
titulo: F1 y F-beta
titulo_en: F1 and F-beta scores
alias:
  - puntuación F1
  - medida F
  - F-score
modulo: 13
submodulo: '13.2'
orden: 6
nivel: basico
prerrequisitos:
  - precision
  - sensibilidad-o-recall
relaciones:
  - tipo: relacionado
    id: curva-precision-recall
etiquetas:
  - media armónica
  - precisión y sensibilidad
  - recuperación de información
  - clases desbalanceadas
  - métricas
resumen: >
  F1 es la media armónica de la precisión y la sensibilidad; F-beta da beta veces más importancia a la
  sensibilidad. Solo son altas cuando ambas componentes lo son.
formula: 'F_1 = \frac{2PR}{P + R}, \qquad F_\beta = \frac{(1 + \beta^2)PR}{\beta^2 P + R}'
visualizacion:
  componente: MetricThreshold
  parametros:
    modo: umbral
    metrica: fbeta
    valores:
      umbral: 0.8
      separacion: 2
      prevalencia: 0.15
      n: 1000
      beta: 2
    casos:
      - nombre: 'Revisión de documentos legales'
        descripcion: 'Perder un documento relevante es peor que revisar uno de más: con β = 2 la métrica premia umbrales más bajos que F1, donde la sensibilidad es alta.'
        valores: {umbral: 0.8, separacion: 2, prevalencia: 0.15, n: 1000, beta: 2}
      - nombre: 'Recomendaciones visibles'
        descripcion: 'Mostrar recomendaciones malas cansa al usuario: con β = 0.5 la métrica premia umbrales altos con alta precisión.'
        valores: {umbral: 2, separacion: 2, prevalencia: 0.15, n: 1000, beta: 0.5}
      - nombre: 'Peso igual'
        descripcion: 'Con β = 1 se obtiene F1, que trata igual a la precisión y a la sensibilidad.'
        valores: {umbral: 1.3, separacion: 2, prevalencia: 0.15, n: 1000, beta: 1}
referencias:
  - clave: murphy
  - clave: james-isl
publicado: true
---

## Intuición

Un despacho de abogados usa un clasificador para encontrar, entre cien mil documentos, los relevantes para un juicio. Le importan dos cosas: que lo que el modelo marca sea relevante, la precisión, y que no se escape nada relevante, la sensibilidad. Un modelo que marca un solo documento acierta en ese uno pero pierde casi todos; uno que marca todo no pierde nada pero obliga a leer todo. Se necesita un número que solo sea alto cuando ambas lo son.

F1 combina las dos con la media armónica. A diferencia del promedio común, la media armónica se hunde si cualquiera de las dos es baja: con precisión 1 y sensibilidad 0.1, el promedio común es 0.55 pero F1 es apenas 0.18. Así, ningún modelo puede obtener un F1 alto sacrificando por completo una de las dos.

Cuando un tipo de error importa más, F-beta inclina la balanza. Con $\beta = 2$ la sensibilidad cuenta como el doble, útil para el despacho, que no quiere perder documentos; con $\beta = 0.5$ cuenta más la precisión, útil para un sistema que recomienda productos y no quiere molestar con sugerencias malas.

## Definición

:::definicion[F1 y F-beta]
Con la precisión $P = VP/(VP + FP)$ y la sensibilidad $R = VP/(VP + FN)$,
$$
F_1 = \frac{2PR}{P + R} = \frac{2\,VP}{2\,VP + FP + FN},
\qquad
F_\beta = \frac{(1 + \beta^2)PR}{\beta^2 P + R} = \frac{(1 + \beta^2)\,VP}{(1 + \beta^2)\,VP + \beta^2 FN + FP},
$$
con $\beta > 0$. $F_1$ es la media armónica de $P$ y $R$; $F_\beta$ es la media armónica ponderada que da peso $\beta^2$ a $R$ frente a $P$.
:::

:::nota[Qué representa cada elemento]
- $P$ = qué fracción de los documentos marcados es relevante.
- $R$ = qué fracción de los documentos relevantes se marcó.
- $\beta$ = cuántas veces más importa no perder documentos que no leer de más.
:::

:::nota[Qué hace cada parámetro]
- **$\beta$:** si aumenta por encima de 1, $F_\beta$ se acerca a la sensibilidad y el mejor umbral baja; si es menor que 1, se acerca a la precisión y el mejor umbral sube.
- **$t$, umbral:** recorre el compromiso entre $P$ y $R$; $F_\beta$ suele tener un máximo intermedio.
- **$\pi$, proporción de positivos:** cambia la precisión y, con ella, el valor de $F_\beta$.
:::

:::nota[Qué significa cada símbolo]
- $P$: precisión; $R$: sensibilidad o recall; $\beta$: peso de la sensibilidad.
- $VP$, $FP$, $FN$: verdaderos positivos, falsos positivos y falsos negativos.
:::

## Cómo usar la visualización

Los histogramas y el umbral funcionan como en la matriz de confusión. La fórmula muestra $F_\beta$ y su valor con el umbral actual, y el control $\beta$ fija el peso de la sensibilidad. El panel da también la precisión y la sensibilidad, para ver qué componente arrastra el valor. La reproducción recorre los umbrales.

Reproduce y busca el umbral con mayor $F_\beta$. Cambia $\beta$ a 0.5 y observa que el mejor umbral se desplaza a la derecha. Lleva el umbral a un extremo y comprueba que $F_\beta$ cae aunque una de las componentes sea casi 1.

## Ejemplo

Un modelo tiene precisión $P = 0.6$ y sensibilidad $R = 0.9$.

1. $F_1 = \frac{2 \cdot 0.6 \cdot 0.9}{0.6 + 0.9} = \frac{1.08}{1.5} = 0.72$. El promedio común sería $0.75$.
2. $F_2 = \frac{5 \cdot 0.54}{4 \cdot 0.6 + 0.9} = \frac{2.7}{3.3} \approx 0.818$: más alto, porque la sensibilidad, que es la componente buena, pesa más.
3. $F_{0.5} = \frac{1.25 \cdot 0.54}{0.25 \cdot 0.6 + 0.9} = \frac{0.675}{1.05} \approx 0.643$: más bajo, porque ahora pesa más la precisión.
4. Un modelo extremo con $P = 1$ y $R = 0.1$: promedio común $0.55$, pero $F_1 = \frac{0.2}{1.1} \approx 0.182$.
5. Con las cuentas $VP = 90$, $FP = 60$ y $FN = 10$, que dan $P = 0.6$ y $R = 0.9$, la fórmula directa da $F_1 = \frac{180}{180 + 60 + 10} = 0.72$, igual que antes.

:::figura[Recomendaciones visibles: con β = 0.5 la métrica favorece un umbral alto, donde la precisión es alta aunque la sensibilidad baje.]{componente="MetricThreshold"}
```yaml
modo: umbral
metrica: fbeta
valores:
  umbral: 2
  separacion: 2
  prevalencia: 0.15
  n: 1000
  beta: 0.5
```
:::

## Propiedades

- **Media armónica:** $\min(P, R) \le F_1 \le \frac{P + R}{2}$, y queda más cerca de la menor de las dos.
- **Ignora los verdaderos negativos:** no usa $VN$, lo que la hace útil cuando los negativos son abrumadores, como en búsqueda de documentos.
- **Casos límite:** $F_\beta \to R$ cuando $\beta \to \infty$ y $F_\beta \to P$ cuando $\beta \to 0$.
- **Depende del umbral y de la prevalencia:** el mismo modelo tiene F1 distintos en poblaciones con distinta proporción de positivos.
- **No es simétrica en las clases:** intercambiar cuál clase es la positiva cambia su valor.

:::figura[Peso igual: con β = 1 la métrica es F1 y su máximo queda entre los umbrales que favorecen a una u otra componente.]{componente="MetricThreshold"}
```yaml
modo: umbral
metrica: f1
valores:
  umbral: 1.3
  separacion: 2
  prevalencia: 0.15
  n: 1000
```
:::

## Errores comunes

- **Usar F1 cuando los verdaderos negativos importan.** Un modelo que confunde muchos negativos puede tener buen F1 si los positivos son pocos.
- **Promediar precisión y sensibilidad con la media común.** Esconde el caso en que una de las dos es muy baja.
- **Elegir β sin justificarlo.** El valor debe reflejar la importancia relativa de los errores en el problema, no el que da el mejor número.
- **Comparar F1 de problemas con prevalencias distintas.** No son comparables, porque la precisión depende de la proporción de positivos.

:::figura[Umbral extremo: con umbral 3.5 la precisión es alta pero la sensibilidad es muy baja, y F2 cae aunque una de sus componentes sea buena.]{componente="MetricThreshold"}
```yaml
modo: umbral
metrica: fbeta
valores:
  umbral: 3.5
  separacion: 2
  prevalencia: 0.15
  n: 1000
  beta: 2
```
:::

## Conexiones

Combina la [[precision]] y la [[sensibilidad-o-recall|sensibilidad]] con la [[media-armonica]] y se lee en la [[matriz-de-confusion]] sin usar los verdaderos negativos. Su máximo es un punto de la [[curva-precision-recall]]. Para varias clases se promedia de forma macro, micro o ponderada.

## Formulario

:::formula[F1]
$$
F_1 = \frac{2PR}{P + R} = \frac{2\,VP}{2\,VP + FP + FN}
$$

- $P$: precisión; $R$: sensibilidad; $VP$, $FP$, $FN$: casillas de la matriz de confusión.
:::

:::formula[F-beta]
$$
F_\beta = \frac{(1 + \beta^2)PR}{\beta^2 P + R}
$$

- $\beta > 0$: peso relativo de la sensibilidad; $\beta = 1$ da $F_1$.
:::

:::formula[F-beta con cuentas]
$$
F_\beta = \frac{(1 + \beta^2)\,VP}{(1 + \beta^2)\,VP + \beta^2 FN + FP}
$$

- Los falsos negativos se multiplican por $\beta^2$, así que pesan más cuando $\beta > 1$.
:::
