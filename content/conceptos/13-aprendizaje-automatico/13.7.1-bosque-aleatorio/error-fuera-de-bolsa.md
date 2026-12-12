---
id: error-fuera-de-bolsa
titulo: Error fuera de bolsa (out-of-bag)
titulo_en: Out-of-bag error
alias:
  - out-of-bag
  - OOB
  - error OOB
  - estimación fuera de bolsa
modulo: 13
submodulo: '13.7.1'
orden: 4
nivel: intermedio
prerrequisitos:
  - algoritmo-del-bosque-aleatorio
  - validacion-cruzada-k-fold
relaciones:
  - tipo: relacionado
    id: validacion-por-retencion-hold-out
  - tipo: relacionado
    id: validacion-cruzada-dejando-uno-fuera
etiquetas:
  - métodos de ensamble
  - muestra bootstrap
  - estimación del error
  - validación
resumen: >
  Estimación del error de un bosque que clasifica cada ejemplo de entrenamiento solo con los árboles
  cuya muestra bootstrap no lo incluyó; funciona como una validación gratuita, sin separar datos.
formula: '\widehat{\text{Err}}_{\text{OOB}} = \frac{1}{n}\sum_{i=1}^{n} \mathbf{1}\{\hat{y}_i^{\text{OOB}} \ne y_i\}'
visualizacion:
  componente: RandomForestLab
  parametros:
    modo: oob
    conjunto: lunas
    semilla: 4
referencias:
  - clave: hastie-esl
    capitulo: '15'
  - clave: james-isl
    capitulo: '8'
publicado: true
---

## Intuición

Para saber si un modelo generaliza hay que probarlo con datos que no vio. En la mayoría de los métodos eso obliga a apartar datos o a entrenar varias veces con validación cruzada. El bosque aleatorio trae esa prueba incluida.

Cada árbol se entrena con una muestra bootstrap, y por azar alrededor de un tercio de los ejemplos no entra en ella. Para ese árbol, esos ejemplos son datos nuevos. Si se toma un ejemplo cualquiera y se pregunta solo a los árboles que nunca lo vieron, su votación es una predicción honesta para ese ejemplo, como si viniera de un conjunto de prueba.

Haciendo lo mismo con todos los ejemplos y contando los errores se obtiene el **error fuera de bolsa**. Sale del mismo entrenamiento, sin datos adicionales y sin volver a entrenar. Es parecido a una validación cruzada en la que cada ejemplo queda fuera de muchos modelos distintos, aunque, como toda estimación hecha con una muestra, tiene su propio error.

## Definición

:::definicion[Error fuera de bolsa]
Sea un bosque de $B$ árboles en el que $c_{bi}$ es el número de veces que el ejemplo $i$ aparece en la muestra bootstrap del árbol $b$. El conjunto de árboles que no vieron al ejemplo $i$ es $O_i = \{b : c_{bi} = 0\}$. La predicción fuera de bolsa de $i$ es el voto de esos árboles:
$$
\hat{y}_i^{\text{OOB}} = \operatorname{moda}\{\hat{f}_b(\mathbf{x}_i) : b \in O_i\},
$$
y el error fuera de bolsa es la proporción de ejemplos mal clasificados, entre los que tienen $O_i$ no vacío:
$$
\widehat{\text{Err}}_{\text{OOB}} = \frac{1}{n}\sum_{i=1}^{n} \mathbf{1}\{\hat{y}_i^{\text{OOB}} \ne y_i\}.
$$
:::

Cada ejemplo queda fuera de una muestra bootstrap con probabilidad $(1 - 1/n)^n \approx e^{-1} \approx 0.368$, así que en promedio lo juzgan unos $0.368\,B$ árboles. Con pocos árboles algunos ejemplos no tienen ningún árbol en $O_i$ y se omiten; con $B$ grande todos lo tienen. En regresión se promedian los árboles de $O_i$ y se reporta el error cuadrático medio.

:::nota[Qué significa cada símbolo]
- $B$: número de árboles; $n$: número de ejemplos de entrenamiento.
- $c_{bi}$: veces que el ejemplo $i$ aparece en la muestra bootstrap del árbol $b$.
- $O_i$: conjunto de árboles que no usaron el ejemplo $i$.
- $\hat{f}_b(\mathbf{x}_i)$: clase que el árbol $b$ asigna al ejemplo $i$.
- $\hat{y}_i^{\text{OOB}}$: voto mayoritario de los árboles de $O_i$; $y_i$: clase verdadera.
- $\mathbf{1}\{\cdot\}$: indicadora, vale 1 si se cumple la condición y 0 si no.
- $\widehat{\text{Err}}_{\text{OOB}}$: error fuera de bolsa; $e$: base de los logaritmos naturales.
:::

## Cómo usar la visualización

La animación agrega árboles a un bosque entrenado con 200 puntos. En el plano, los anillos son los puntos que el árbol más reciente dejó fuera de su muestra, y una cruz marca un punto cuyo voto fuera de bolsa, con los árboles que van hasta ese momento, es incorrecto. La gráfica de abajo compara el error fuera de bolsa con el error medido en 600 puntos de prueba independientes.

Con la semilla inicial, el primer árbol deja fuera 73 de los 200 puntos (36.5 %, contra 36.7 % de la fórmula) y se equivoca en 13 de ellos. Observa que el número de puntos con voto fuera de bolsa crece hasta llegar a 200 con 10 árboles, y que al final, con 100 árboles, el error fuera de bolsa es 7.5 % y el de prueba 8.0 %. Baja el número de árboles a 5 y observa que todavía hay puntos sin voto.

## Ejemplo

Una cooperativa clasifica 200 parcelas como sanas o con plaga a partir de dos índices medidos con imágenes de satélite, y entrena un bosque de 100 árboles sin apartar datos de prueba.

1. **Árbol 1.** Su muestra bootstrap deja fuera 68 parcelas (34.0 %). El árbol clasifica mal 8 de ellas: con un solo árbol, $\widehat{\text{Err}}_{\text{OOB}} = 8/68 = 11.8\,\%$.
2. **Tres árboles.** 154 parcelas ya quedaron fuera de al menos una muestra; su voto fuera de bolsa falla en 10.4 % de ellas.
3. **Veinte árboles.** Las 200 parcelas tienen voto fuera de bolsa y el error es 10.5 %.
4. **Cien árboles.** $\widehat{\text{Err}}_{\text{OOB}} = 8.0\,\%$. Para comprobarlo, la cooperativa clasifica 600 parcelas nuevas revisadas en campo: el error real es 8.5 %.

La estimación fuera de bolsa quedó medio punto porcentual por debajo del error en parcelas nuevas, sin haber apartado ni una parcela del entrenamiento.

:::figura[Las 200 parcelas: con 100 árboles el error fuera de bolsa es 8.0 % y el error en 600 parcelas nuevas es 8.5 %. El primer árbol deja fuera 68 parcelas y se equivoca en 8.]{componente="RandomForestLab"}
```yaml
modo: oob
conjunto: lunas
semilla: 2
clases:
  - sana
  - con plaga
variables:
  - índice de vegetación
  - índice de humedad
contexto: Cada punto es una parcela; las coordenadas son dos índices calculados con imágenes de satélite.
```
:::

## Propiedades

- **Fracción fuera de bolsa.** Cada árbol deja fuera en promedio la fracción $(1-1/n)^n$ de los ejemplos: 0.367 con $n = 200$ y 0.363 con $n = 40$; ambas cercanas al límite $e^{-1} = 0.368$.
- **Costo cero.** Se calcula con los mismos árboles del entrenamiento: basta guardar qué ejemplos usó cada árbol. Una validación cruzada con 10 pliegues exigiría entrenar 10 bosques.
- **Precisión limitada por $n$.** El error fuera de bolsa es un promedio sobre $n$ ejemplos, así que su error estándar es del orden de $\sqrt{\text{Err}(1-\text{Err})/n}$. Con $n = 40$ y un error cercano a 15 % eso es casi 6 puntos porcentuales: en la figura el error fuera de bolsa es 25.0 % mientras el de prueba es 15.5 %.

:::figura[Solo 40 puntos de entrenamiento: el error fuera de bolsa con 100 árboles es 25.0 % y el de prueba 15.5 %. Con pocos datos la estimación es poco precisa.]{componente="RandomForestLab"}
```yaml
modo: oob
conjunto: lunas
puntos: 40
semilla: 6
```
:::

- **Parecido con la validación cruzada.** Cada ejemplo es juzgado por modelos que no lo vieron, como en la validación cruzada dejando uno fuera, aunque cada voto proviene de solo un tercio de los árboles.

## Errores comunes

- **Tratar el error fuera de bolsa como el error exacto.** Es una estimación con su propia variabilidad. Con otra semilla y los mismos 200 puntos de tamaño, el error fuera de bolsa con 100 árboles es 13.5 % y el de prueba 8.7 %.

:::figura[Otra muestra de 200 puntos: el error fuera de bolsa con 100 árboles es 13.5 % y el error de prueba 8.7 %. La diferencia es error de muestreo de la estimación.]{componente="RandomForestLab"}
```yaml
modo: oob
conjunto: lunas
semilla: 7
```
:::

- **Calcularlo con muy pocos árboles.** Con 5 árboles todavía hay 16 de 200 puntos que no quedaron fuera de ninguna muestra y los demás reciben uno o dos votos; el error fuera de bolsa con 1 árbol es 17.8 % aunque el bosque completo termina en 7.5 %.

:::figura[Bosque de solo 10 árboles: con 5 árboles 184 de los 200 puntos tienen voto fuera de bolsa; con 10 ya lo tienen todos y el error fuera de bolsa es 10.0 % frente a 9.0 % de prueba.]{componente="RandomForestLab"}
```yaml
modo: oob
conjunto: lunas
arboles: 10
semilla: 4
```
:::

- **Usar el error de entrenamiento del bosque en su lugar.** Al predecir un ejemplo con todos los árboles, la mayoría lo vio en su muestra y lo clasifica bien: el error de entrenamiento de un bosque profundo suele ser casi 0 y no dice nada de la generalización.

## Conexiones

El error fuera de bolsa aprovecha los ejemplos que la muestra bootstrap deja fuera en el [[algoritmo-del-bosque-aleatorio]]. Cumple el papel de la [[validacion-por-retencion-hold-out]] sin apartar datos y se parece a la [[validacion-cruzada-dejando-uno-fuera]], porque cada ejemplo lo juzgan modelos que no lo vieron; frente a la [[validacion-cruzada-k-fold]] evita entrenar varios bosques. Se usa para elegir los [[hiperparametros-del-bosque-aleatorio]] y la misma idea, aplicada al barajar una variable, sirve para medir la [[importancia-de-variables-en-bosques-aleatorios]].

## Formulario

:::formula[Árboles que no vieron un ejemplo]
$$
O_i = \{b : c_{bi} = 0\}
$$

- $b$: índice de un árbol; $c_{bi}$: veces que el ejemplo $i$ aparece en la muestra bootstrap del árbol $b$.
:::

:::formula[Predicción fuera de bolsa]
$$
\hat{y}_i^{\text{OOB}} = \operatorname{moda}\{\hat{f}_b(\mathbf{x}_i) : b \in O_i\}
$$

- $\hat{f}_b(\mathbf{x}_i)$: clase que el árbol $b$ asigna al ejemplo $i$; $\operatorname{moda}$: clase más votada.
:::

:::formula[Error fuera de bolsa]
$$
\widehat{\text{Err}}_{\text{OOB}} = \frac{1}{n}\sum_{i=1}^{n} \mathbf{1}\{\hat{y}_i^{\text{OOB}} \ne y_i\}
$$

- $n$: número de ejemplos con al menos un árbol en $O_i$; $y_i$: clase verdadera.
- $\mathbf{1}\{\cdot\}$: indicadora del error.
:::

:::formula[Fracción de ejemplos fuera de una muestra]
$$
\left(1 - \frac{1}{n}\right)^n \approx e^{-1} \approx 0.368
$$

- $n$: tamaño de la muestra bootstrap, igual al número de ejemplos; $e$: base de los logaritmos naturales.
:::

:::formula[Error estándar aproximado de la estimación]
$$
\operatorname{EE} \approx \sqrt{\frac{\text{Err}\,(1 - \text{Err})}{n}}
$$

- $\text{Err}$: error real del bosque; $n$: número de ejemplos promediados.
:::
