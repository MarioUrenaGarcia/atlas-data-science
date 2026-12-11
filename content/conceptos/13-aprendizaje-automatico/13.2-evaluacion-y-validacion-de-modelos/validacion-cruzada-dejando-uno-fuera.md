---
id: validacion-cruzada-dejando-uno-fuera
titulo: Validación cruzada dejando uno fuera
titulo_en: Leave-one-out cross-validation
alias:
  - LOOCV
  - dejar uno fuera
  - jackknife de predicción
modulo: 13
submodulo: '13.2'
orden: 28
nivel: basico
prerrequisitos:
  - validacion-cruzada-k-fold
relaciones:
  - tipo: caso-particular
    id: validacion-cruzada-k-fold
etiquetas:
  - n pliegues
  - muestras pequeñas
  - estimación casi insesgada
  - costo computacional
  - validación
resumen: >
  Validación cruzada con tantos pliegues como datos: cada caso se predice con un modelo entrenado con todos
  los demás. Usa casi todos los datos para entrenar, a costa de entrenar n modelos.
formula: '\text{CV}_{(n)} = \frac{1}{n}\sum_{i=1}^{n} L\big(y_i, \hat f_{-i}(\mathbf{x}_i)\big)'
visualizacion:
  componente: CrossValidationViz
  parametros:
    modo: loo
    valores:
      n: 20
      grado: 3
      ruido: 0.3
    casos:
      - nombre: 'Ensayo con pocos pacientes'
        descripcion: 'Con 20 pacientes, cada uno se predice con un modelo entrenado con los otros 19: se aprovechan casi todos los datos.'
        valores: {n: 20, grado: 3, ruido: 0.3}
      - nombre: 'Modelo inestable'
        descripcion: 'Con grado 9, quitar un solo punto cambia mucho el ajuste y algunos errores individuales son enormes.'
        valores: {n: 20, grado: 9, ruido: 0.3}
      - nombre: 'Más pacientes'
        descripcion: 'Con 60 pacientes hay 60 modelos que entrenar; el costo crece con n.'
        valores: {n: 60, grado: 3, ruido: 0.3}
referencias:
  - clave: james-isl
  - clave: hastie-esl
publicado: true
---

## Intuición

Un ensayo clínico pequeño tiene datos de 20 pacientes. Apartar 4 para prueba sería sacrificar una quinta parte de lo poco que hay. La validación cruzada dejando uno fuera lleva la idea de la validación cruzada al extremo: se aparta un solo paciente, se entrena con los otros 19, se predice al apartado y se anota el error; se repite con cada uno de los 20 y se promedian los errores.

Como cada modelo se entrena con todos los datos menos uno, se parece mucho al modelo que se entrenaría con todos, y la estimación casi no tiene el sesgo pesimista de usar menos datos. Además, no depende del azar: solo hay una forma de dejar uno fuera.

A cambio, hay que entrenar tantos modelos como datos, lo que puede ser carísimo, y la estimación puede ser muy variable: los $n$ modelos son casi iguales entre sí, así que sus errores no se compensan como lo harían errores de modelos más distintos. Para la regresión lineal existe un atajo exacto que evita reentrenar.

## Definición

:::definicion[Validación cruzada dejando uno fuera]
Para cada $i = 1, \dots, n$, sea $\hat f_{-i}$ el modelo entrenado con todos los casos excepto el $i$. La estimación es
$$
\text{CV}_{(n)} = \frac{1}{n}\sum_{i=1}^{n} L\big(y_i, \hat f_{-i}(\mathbf{x}_i)\big).
$$
Es la validación cruzada k-fold con $k = n$.
:::

:::teorema[Atajo para mínimos cuadrados]
En regresión lineal por mínimos cuadrados, con valores ajustados $\hat y_i$ usando todos los datos y apalancamientos $h_{ii}$ (los elementos diagonales de la matriz sombrero),
$$
y_i - \hat f_{-i}(\mathbf{x}_i) = \frac{y_i - \hat y_i}{1 - h_{ii}},
$$
así que el error dejando uno fuera se obtiene con un solo ajuste.
:::

:::nota[Qué representa cada elemento]
- $\hat f_{-i}$ = el modelo entrenado sin el paciente $i$.
- $L(y_i, \hat f_{-i}(\mathbf{x}_i))$ = el error al predecir a ese paciente.
- $h_{ii}$ = qué tanto influye el paciente $i$ en su propio valor ajustado.
:::

:::nota[Qué hace cada parámetro]
- **$n$, tamaño de la muestra:** también es el número de modelos; si aumenta, el costo crece en proporción.
- **$d$, grado del polinomio:** con modelos flexibles, quitar un punto cambia mucho el ajuste y algunos errores individuales se disparan.
- **$\sigma$, ruido:** si aumenta, sube el error y su variabilidad.
:::

:::nota[Qué significa cada símbolo]
- $n$: número de casos y de modelos; $\hat f_{-i}$: modelo sin el caso $i$; $L$: pérdida.
- $\hat y_i$: valor ajustado con todos los datos; $h_{ii}$: apalancamiento del caso $i$.
:::

## Cómo usar la visualización

En la pestaña "Pliegues y errores", cada fila es un modelo y cada columna un paciente, ordenado por su valor de $x$: la celda naranja de cada fila es el paciente que se dejó fuera, así que forman una diagonal. A la derecha están los errores individuales; si hay muchas filas se muestran las cercanas al modelo actual. La pestaña del ajuste muestra el polinomio sin el paciente actual. La reproducción avanza de un paciente al siguiente.

Reproduce y observa la diagonal naranja. Sube el grado a 9 y busca los errores que se disparan, normalmente en los extremos. Compara el promedio con el error real en el panel.

## Ejemplo

Cuatro pacientes con dosis $x = 1, 2, 3, 4$ y respuesta $y = 2, 3, 5, 4$; el modelo es la media de los demás valores, la predicción más sencilla.

1. Dejando fuera al primero: media de $3, 5, 4$ igual a 4; error $(2 - 4)^2 = 4$.
2. Al segundo: media de $2, 5, 4$ igual a $11/3 \approx 3.667$; error $(3 - 3.667)^2 \approx 0.444$.
3. Al tercero: media de $2, 3, 4$ igual a 3; error $(5 - 3)^2 = 4$.
4. Al cuarto: media de $2, 3, 5$ igual a $10/3 \approx 3.333$; error $(4 - 3.333)^2 \approx 0.444$.
5. $\text{CV}_{(4)} = (4 + 0.444 + 4 + 0.444)/4 \approx 2.22$. El error de entrenamiento de la media, $\frac{1}{4}\sum(y_i - 3.5)^2 = 1.25$, es menor: dejar uno fuera elimina el optimismo.

:::figura[Modelo inestable: con grado 9 y 20 pacientes, algunos modelos sin un punto del extremo predicen muy mal a ese punto, y su barra de error domina.]{componente="CrossValidationViz"}
```yaml
modo: loo
valores:
  n: 20
  grado: 9
  ruido: 0.3
```
:::

## Propiedades

- **Casi insesgada:** cada modelo usa $n - 1$ casos, casi lo mismo que el modelo final.
- **Determinista:** no depende de ninguna partición al azar.
- **Varianza alta:** los $n$ modelos son muy parecidos y sus errores están correlacionados, así que el promedio puede variar mucho de una muestra a otra.
- **Costo:** $n$ ajustes, salvo atajos como el de mínimos cuadrados o el de vecinos más cercanos.
- **Relación con el jackknife:** comparte la idea de recalcular dejando un dato fuera, usada para estimar sesgos y varianzas.

:::figura[Más pacientes: con 60 pacientes hay 60 modelos; el grid muestra solo los cercanos al actual y el promedio se estabiliza.]{componente="CrossValidationViz"}
```yaml
modo: loo
valores:
  n: 60
  grado: 3
  ruido: 0.3
```
:::

## Errores comunes

- **Usarla con modelos costosos.** Entrenar una red $n$ veces rara vez compensa; 5 o 10 pliegues suelen bastar.
- **Creer que es siempre la mejor estimación.** Su menor sesgo se paga con mayor varianza.
- **Aplicarla con casos agrupados.** Dejar fuera un registro de un paciente que tiene otros en el entrenamiento da una estimación optimista.
- **Olvidar el atajo.** En regresión lineal no hace falta reentrenar: basta la fórmula con los apalancamientos.

:::figura[Ajuste sin un paciente: al abrir la pestaña del ajuste se ve el polinomio entrenado con 19 de 20 puntos y, resaltado, el que se predice.]{componente="CrossValidationViz"}
```yaml
modo: loo
valores:
  n: 20
  grado: 3
  ruido: 0.5
```
:::

## Conexiones

Es el caso $k = n$ de la [[validacion-cruzada-k-fold]] y lleva al extremo la idea de la [[validacion-por-retencion-hold-out|retención]]. Su atajo usa la regresión por mínimos cuadrados, y su promedio es una [[media-aritmetica]] de errores fuertemente correlacionados. Mide la [[generalizacion]] con el menor sesgo posible entre los esquemas de validación cruzada.

## Formulario

:::formula[Validación dejando uno fuera]
$$
\text{CV}_{(n)} = \frac{1}{n}\sum_{i=1}^{n} L\big(y_i, \hat f_{-i}(\mathbf{x}_i)\big)
$$

- $\hat f_{-i}$: modelo entrenado sin el caso $i$; $L$: pérdida; $n$: número de casos.
:::

:::formula[Atajo de mínimos cuadrados]
$$
y_i - \hat f_{-i}(\mathbf{x}_i) = \frac{y_i - \hat y_i}{1 - h_{ii}}
$$

- $\hat y_i$: valor ajustado con todos los datos; $h_{ii}$: apalancamiento, elemento diagonal de $\mathbf{H} = \mathbf{X}(\mathbf{X}^\top\mathbf{X})^{-1}\mathbf{X}^\top$.
:::
