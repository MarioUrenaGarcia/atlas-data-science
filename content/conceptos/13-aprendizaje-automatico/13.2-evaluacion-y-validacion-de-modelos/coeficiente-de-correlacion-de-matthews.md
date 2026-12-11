---
id: coeficiente-de-correlacion-de-matthews
titulo: Coeficiente de correlación de Matthews
titulo_en: Matthews correlation coefficient
alias:
  - MCC
  - coeficiente phi
modulo: 13
submodulo: '13.2'
orden: 18
nivel: basico
prerrequisitos:
  - matriz-de-confusion
relaciones:
  - tipo: contrasta
    id: exactitud
etiquetas:
  - correlación
  - clases desbalanceadas
  - coeficiente phi
  - métrica equilibrada
  - clasificación binaria
resumen: >
  Correlación entre la clase real y la predicha, calculada con las cuatro casillas de la matriz de confusión.
  Vale 1 en la clasificación perfecta, 0 al nivel del azar y es confiable con clases desbalanceadas.
formula: '\text{MCC} = \frac{VP \cdot VN - FP \cdot FN}{\sqrt{(VP + FP)(VP + FN)(VN + FP)(VN + FN)}}'
visualizacion:
  componente: MetricThreshold
  parametros:
    modo: umbral
    metrica: mcc
    valores:
      umbral: 2
      separacion: 2.5
      prevalencia: 0.05
      n: 2000
    casos:
      - nombre: 'Piezas defectuosas'
        descripcion: 'Con 5 % de piezas defectuosas, el MCC del umbral actual resume en un número cómo le va al modelo con ambas clases.'
        valores: {umbral: 2, separacion: 2.5, prevalencia: 0.05, n: 2000}
      - nombre: 'Nunca alarmar'
        descripcion: 'Con umbral 6 nadie se marca: la exactitud es 0.95 pero el MCC vale 0, porque la predicción no tiene relación con la clase.'
        valores: {umbral: 6, separacion: 2.4, prevalencia: 0.05, n: 2000}
      - nombre: 'Clasificador sin información'
        descripcion: 'Con separación 0 el MCC ronda 0 para cualquier umbral, aunque la exactitud cambie mucho.'
        valores: {umbral: 1, separacion: 0, prevalencia: 0.05, n: 2000}
referencias:
  - clave: murphy
  - clave: agresti
publicado: true
---

## Intuición

Una fábrica produce 5 % de piezas defectuosas. Un detector que dice "buena" a todas acierta el 95 % de las veces, y la exactitud lo aplaudiría. El F1, que solo mira la clase positiva, tampoco cuenta toda la historia. Hace falta un número que trate igual a ambas clases y que valga cero para cualquier predicción que no tenga relación con la realidad.

El coeficiente de correlación de Matthews es ese número. Si se codifica la clase real y la predicha como ceros y unos, el MCC es simplemente su coeficiente de correlación de Pearson. Una correlación de 1 significa predicción perfecta; de 0, que la predicción no dice nada sobre la clase; de $-1$, que siempre dice lo contrario. El detector que dice "buena" a todo tiene correlación cero, porque su predicción no varía.

El MCC usa las cuatro casillas de la matriz de confusión. Solo es alto si el modelo acierta en los positivos y en los negativos a la vez, así que no se deja engañar por el desbalance de clases. Por eso se recomienda cuando una clase es rara y se quiere un solo número.

## Definición

:::definicion[Coeficiente de correlación de Matthews]
Con las casillas de la matriz de confusión,
$$
\text{MCC} = \frac{VP \cdot VN - FP \cdot FN}{\sqrt{(VP + FP)(VP + FN)(VN + FP)(VN + FN)}},
$$
definido como 0 cuando algún factor del denominador es 0. Es el coeficiente de Pearson entre las variables indicadoras de la clase real y de la predicha, también llamado coeficiente $\phi$.
:::

:::nota[Qué representa cada elemento]
- $VP \cdot VN$ = cuánto coinciden predicción y realidad en ambas clases.
- $FP \cdot FN$ = cuánto se contradicen.
- El denominador = el producto de los totales de filas y columnas, que normaliza el resultado entre $-1$ y 1.
:::

:::nota[Qué hace cada parámetro]
- **$t$, umbral:** el MCC tiene un máximo en umbrales intermedios y cae a 0 o cerca de 0 en los extremos, donde casi todo se predice igual.
- **$d$, separación:** si aumenta, el MCC máximo sube hacia 1.
- **$\pi$, proporción de positivos:** el MCC sigue siendo informativo aunque $\pi$ sea pequeño.
:::

:::nota[Qué significa cada símbolo]
- $VP$, $VN$, $FP$, $FN$: casillas de la matriz de confusión.
- $\phi$: coeficiente de correlación entre dos variables binarias.
:::

## Cómo usar la visualización

La fórmula de arriba calcula el MCC con las cuentas del umbral actual y el panel lo compara con la exactitud, la precisión, la sensibilidad y el F1. Los histogramas y la tabla funcionan como en la matriz de confusión. La reproducción recorre los umbrales.

Reinicia, para que el umbral vuelva a 6, reproduce y observa que el MCC sube, alcanza un máximo y vuelve a cero. Carga "Nunca alarmar" y compara el MCC con la exactitud. Baja la separación a 0 y comprueba que el MCC se queda cerca de cero con cualquier umbral.

## Ejemplo

Se comparan dos detectores de piezas defectuosas.

1. Detector A en 100 piezas: $VP = 40$, $FP = 10$, $VN = 45$, $FN = 5$. Numerador $40 \cdot 45 - 10 \cdot 5 = 1750$.
2. Denominador: $\sqrt{50 \cdot 45 \cdot 55 \cdot 50} = \sqrt{6{,}187{,}500} \approx 2487.5$. $\text{MCC} \approx 0.704$, con exactitud $0.85$.
3. Detector B en 1000 piezas, 22 defectuosas: $VP = 2$, $FP = 3$, $VN = 975$, $FN = 20$. Su exactitud es $0.977$.
4. El MCC de B es $\frac{2 \cdot 975 - 3 \cdot 20}{\sqrt{5 \cdot 22 \cdot 978 \cdot 995}} \approx 0.183$, y su F1 es $0.148$.
5. B parece mejor por exactitud, $0.977$ contra $0.85$, pero solo encuentra 2 de 22 defectos; el MCC lo deja muy por debajo de A.

:::figura[Nunca alarmar: con el umbral más allá de todas las puntuaciones la exactitud es la proporción de piezas buenas y el MCC vale 0.]{componente="MetricThreshold"}
```yaml
modo: umbral
metrica: mcc
valores:
  umbral: 6
  separacion: 2.5
  prevalencia: 0.05
  n: 2000
```
:::

## Propiedades

- **Rango de −1 a 1:** 1 es perfecto, 0 equivale al azar y −1 a acertar siempre lo contrario.
- **Simétrico:** intercambiar cuál clase es la positiva no cambia su valor, a diferencia de la precisión o el F1.
- **Usa las cuatro casillas:** solo es alto si ambos tipos de acierto lo son.
- **Correlación de Pearson:** es la correlación entre las indicadoras de clase real y predicha.
- **Relación con la chi cuadrada:** $\text{MCC}^2 = \chi^2/n$ para la tabla de dos por dos.

:::figura[Clasificador sin información: con separación 0 el MCC ronda 0 para cualquier umbral.]{componente="MetricThreshold"}
```yaml
modo: umbral
metrica: mcc
valores:
  umbral: 1
  separacion: 0
  prevalencia: 0.05
  n: 2000
```
:::

## Errores comunes

- **Leerlo como una proporción.** No es un porcentaje de aciertos: un MCC de 0.5 no significa acertar la mitad.
- **Ignorar los casos indefinidos.** Si el modelo predice siempre la misma clase, el denominador es 0 y por convención el MCC es 0.
- **Compararlo con la exactitud en la misma escala.** Sus valores son mucho menores para el mismo modelo, porque descuenta lo que se acierta por azar.
- **Usarlo con muestras pequeñas sin incertidumbre.** Con pocos positivos, su estimación varía mucho.

:::figura[Clases equilibradas: con 50 % de cada clase el MCC y la exactitud cuentan historias parecidas.]{componente="MetricThreshold"}
```yaml
modo: umbral
metrica: mcc
valores:
  umbral: 1.25
  separacion: 2.5
  prevalencia: 0.5
  n: 2000
```
:::

## Conexiones

Se calcula con las cuatro casillas de la [[matriz-de-confusion]] y se contrasta con la [[exactitud]], que no corrige el desbalance. Es la [[coeficiente-de-correlacion-de-pearson|correlación de Pearson]] entre [[variables-indicadoras]] de la clase real y la predicha. La [[kappa-de-cohen]] es otra forma de descontar el acuerdo esperado por azar.

## Formulario

:::formula[MCC]
$$
\text{MCC} = \frac{VP \cdot VN - FP \cdot FN}{\sqrt{(VP + FP)(VP + FN)(VN + FP)(VN + FN)}}
$$

- $VP$, $VN$: aciertos en cada clase; $FP$, $FN$: errores; los factores del denominador son los totales de filas y columnas.
:::

:::formula[Relación con la chi cuadrada]
$$
\text{MCC}^2 = \frac{\chi^2}{n}
$$

- $\chi^2$: estadístico chi cuadrada de independencia de la tabla de dos por dos; $n$: total de casos.
:::
