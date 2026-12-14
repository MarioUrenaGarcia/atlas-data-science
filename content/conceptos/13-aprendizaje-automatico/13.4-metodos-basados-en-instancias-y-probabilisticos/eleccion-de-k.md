---
id: eleccion-de-k
titulo: Elección de k
titulo_en: Choosing k in kNN
alias:
  - número de vecinos
  - selección de k
modulo: 13
submodulo: '13.4'
orden: 2
nivel: basico
prerrequisitos:
  - k-vecinos-mas-cercanos-knn
  - validacion-cruzada-dejando-uno-fuera
etiquetas:
  - kNN
  - selección de modelos
  - sesgo y varianza
  - validación cruzada
resumen: >
  El número de vecinos k controla el equilibrio entre sesgo y varianza en kNN. Se elige minimizando un error
  estimado por validación cruzada, nunca el error de entrenamiento, que es cero con k = 1.
formula: 'k^{\ast} = \arg\min_k \widehat{\text{Err}}_{\text{CV}}(k), \qquad \widehat{\text{Err}}_{\text{LOO}}(k) = \frac{1}{n}\sum_{i=1}^{n} \mathbf{1}\{\hat{y}^{(k)}_{-i}(\mathbf{x}_i) \ne y_i\}'
visualizacion:
  componente: InstanceLab
  parametros:
    modo: eleccion-k
    kMaximo: 41
    dispersion: 1.4
    puntos: 90
referencias:
  - clave: james-isl
  - clave: hastie-esl
publicado: true
---

## Intuición

En kNN, el número de vecinos es el único control importante. Con un solo vecino, el clasificador cree ciegamente en el caso más parecido, aunque sea una excepción o un error de captura: su frontera es irregular y cambia mucho con cada muestra. Con muchos vecinos, cada predicción promedia una región amplia: la frontera es suave y estable, pero puede borrar diferencias reales entre zonas.

Es el dilema entre sesgo y varianza en su forma más visible. Un k pequeño tiene poco sesgo y mucha varianza; un k grande, mucho sesgo y poca varianza. El mejor k está en medio, y depende de cuánto ruido tengan los datos y de qué tan finas sean las fronteras verdaderas.

No se puede elegir mirando el error de entrenamiento, porque con k = 1 cada punto es su propio vecino y el error es cero. Hay que estimar el error en datos no vistos, por ejemplo dejando fuera cada punto y clasificándolo con los demás.

## Definición

:::definicion[Elección de k por validación cruzada]
Para cada $k$ de una lista de candidatos se estima el error de prueba con validación cruzada. Con dejar uno fuera:
$$
\widehat{\text{Err}}_{\text{LOO}}(k) = \frac{1}{n}\sum_{i=1}^{n} \mathbf{1}\big\{\hat{y}^{(k)}_{-i}(\mathbf{x}_i) \ne y_i\big\},
$$
donde $\hat{y}^{(k)}_{-i}$ es kNN entrenado sin el punto $i$. Se elige $k^{\ast} = \arg\min_k \widehat{\text{Err}}(k)$.
:::

Con dos clases se prefieren valores impares para evitar empates. Una regla práctica de punto de partida es $k \approx \sqrt{n}$.

:::nota[Qué significa cada símbolo]
- $k$: número de vecinos; $k^{\ast}$: el elegido.
- $\widehat{\text{Err}}_{\text{LOO}}(k)$: error estimado dejando uno fuera.
- $\hat{y}^{(k)}_{-i}(\mathbf{x}_i)$: clase predicha para el punto $i$ por kNN con los demás puntos.
- $y_i$: clase verdadera del punto $i$; $n$: número de puntos.
- $\mathbf{1}\{\cdot\}$: indicadora de error.
:::

## Cómo usar la visualización

Cada paso usa el siguiente valor impar de k. A la izquierda, las regiones de decisión de kNN con ese k; a la derecha, el error de entrenamiento y el error de dejar uno fuera contra k, que se van trazando. El panel marca el k con menor error de dejar uno fuera.

Se controlan la dispersión de los grupos y el k máximo.

Experimentos sugeridos:

- Observa que con k = 1 el error de entrenamiento es cero pero el de dejar uno fuera no.
- Sigue la curva de dejar uno fuera y localiza su mínimo; compara las regiones con ese k y con el máximo.
- Sube la dispersión y observa que el mejor k se vuelve más grande.

## Ejemplo

Con 90 puntos de tres clases, el error de dejar uno fuera para algunos valores de k es:

1. $k = 1$: 0.211; error de entrenamiento 0.
2. $k = 5$: 0.156.
3. $k = 17$: 0.100, el mínimo.
4. $k = 41$: 0.133; la frontera ya ignora parte de la estructura.
5. Se elige $k^{\ast} = 17$; la regla $\sqrt{90} \approx 9.5$ da un punto de partida razonable, pero no el mínimo.

:::figura[El ejemplo de la elección de k con tres grupos: la curva de dejar uno fuera baja de 0.211 con k = 1 a su mínimo 0.100 con k = 17 y vuelve a subir, mientras la de entrenamiento empieza en cero.]{componente="InstanceLab"}
```yaml
modo: eleccion-k
kMaximo: 41
dispersion: 1.4
puntos: 90
semilla: 6
```
:::

## Propiedades

- **Sesgo y varianza.** El sesgo crece con $k$ y la varianza decrece.
- **Grados de libertad efectivos.** Aproximadamente $n/k$: con $k = 1$ el modelo tiene tantos parámetros efectivos como puntos.
- **Dependencia del ruido.** Con más traslape entre clases, el mejor $k$ crece.
- **Curva ruidosa.** El error estimado fluctúa entre valores vecinos de $k$; conviene buscar una zona de valores buenos más que un óptimo exacto.

:::figura[Propiedad de dependencia del ruido: con grupos más dispersos, el mínimo de la curva se desplaza a valores de k mayores.]{componente="InstanceLab"}
```yaml
modo: eleccion-k
kMaximo: 61
dispersion: 2.2
puntos: 120
```
:::

## Errores comunes

- **Elegir k por el error de entrenamiento.** Siempre favorece $k = 1$.
- **Usar el mismo conjunto para elegir k y para reportar el error final.** La estimación queda optimista; se necesita un conjunto de prueba aparte o validación cruzada anidada.
- **Tomar k par con dos clases.** Puede haber empates que se resuelven de manera arbitraria.

:::figura[Error común: confiar en el error de entrenamiento. Con grupos compactos, el error de entrenamiento es cero con k = 1 y no indica que otros valores generalizan igual o mejor.]{componente="InstanceLab"}
```yaml
modo: eleccion-k
kMaximo: 21
dispersion: 0.8
puntos: 90
```
:::

## Conexiones

Ajusta el único hiperparámetro de [[k-vecinos-mas-cercanos-knn]] con [[validacion-cruzada-dejando-uno-fuera]] o [[validacion-cruzada-k-fold]], y es un ejemplo directo del [[dilema-sesgo-varianza]] y de [[sobreajuste-y-subajuste]].

## Formulario

:::formula[Error de dejar uno fuera]
$$
\widehat{\text{Err}}_{\text{LOO}}(k) = \frac{1}{n}\sum_{i=1}^{n} \mathbf{1}\{\hat{y}^{(k)}_{-i}(\mathbf{x}_i) \ne y_i\}
$$

- $\hat{y}^{(k)}_{-i}$: kNN sin el punto $i$; $n$: número de puntos.
:::

:::formula[Elección de k]
$$
k^{\ast} = \arg\min_k \widehat{\text{Err}}(k)
$$

- $\widehat{\text{Err}}(k)$: error estimado por validación cruzada.
:::

:::formula[Grados de libertad efectivos]
$$
\text{gl}(k) \approx \frac{n}{k}
$$

- $n$: número de puntos; $k$: vecinos.
:::
