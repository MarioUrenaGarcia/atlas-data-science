---
id: curvas-de-validacion
titulo: Curvas de validación
titulo_en: Validation curves
alias:
  - curva de validación
  - error contra hiperparámetro
modulo: 13
submodulo: '13.2'
orden: 32
nivel: basico
prerrequisitos:
  - validacion-cruzada-k-fold
  - capacidad-de-un-modelo
relaciones:
  - tipo: contrasta
    id: curvas-de-aprendizaje
etiquetas:
  - hiperparámetros
  - vecinos más cercanos
  - complejidad
  - selección de modelos
  - diagnóstico
resumen: >
  Gráfica del error de entrenamiento y del error de validación cruzada contra un hiperparámetro, con los
  datos fijos. Muestra en qué valores el modelo subajusta, en cuáles sobreajusta y cuál conviene.
formula: '\lambda \mapsto \big(\text{err}_{\text{ent}}(\lambda),\ \text{CV}(\lambda)\big), \qquad \lambda^{*} = \arg\min_{\lambda} \text{CV}(\lambda)'
visualizacion:
  componente: CrossValidationViz
  parametros:
    modo: validacion
    valores:
      vecinos: 10
      n: 80
      ruido: 0.3
    casos:
      - nombre: 'Precio de viviendas por vecinos'
        descripcion: 'Con 80 ventas, pocos vecinos dan error de entrenamiento casi nulo y validación alta; muchos vecinos suavizan de más.'
        valores: {vecinos: 10, n: 80, ruido: 0.3}
      - nombre: 'Un solo vecino'
        descripcion: 'Con k = 1 el error de entrenamiento es cero y el de validación es mucho mayor: sobreajuste.'
        valores: {vecinos: 1, n: 80, ruido: 0.3}
      - nombre: 'Demasiados vecinos'
        descripcion: 'Con k = 40, la mitad de los datos, el promedio aplana la curva y ambos errores son altos: subajuste.'
        valores: {vecinos: 40, n: 80, ruido: 0.3}
referencias:
  - clave: james-isl
  - clave: hastie-esl
publicado: true
---

## Intuición

Un modelo de vecinos más cercanos predice el precio de una vivienda promediando los precios de las $k$ viviendas más parecidas. ¿Cuántas usar? Con una sola, el modelo copia el precio de la vecina más cercana, incluido su ruido; con muchas, promedia viviendas que no se parecen tanto y pierde detalle. La curva de validación muestra esa elección: para cada $k$, el error con los datos de entrenamiento y el error estimado por validación cruzada.

El error de entrenamiento suele ser más bajo en el extremo flexible, en este caso con pocos vecinos, y crece al simplificar el modelo. El de validación forma una U: alto en el extremo flexible por sobreajuste, alto en el simple por subajuste, y mínimo en medio. El valor del hiperparámetro en el fondo de la U es el que se elige.

A diferencia de la curva de aprendizaje, que fija el modelo y varía los datos, la curva de validación fija los datos y varía el modelo. Juntas, cubren las dos preguntas del diagnóstico: si cambiar el modelo ayudaría y si conseguir más datos ayudaría.

## Definición

:::definicion[Curva de validación]
Para valores $\lambda_1, \lambda_2, \dots$ de un hiperparámetro, con los datos fijos, se calcula el error de entrenamiento $\text{err}_{\text{ent}}(\lambda)$ del modelo ajustado con todos los datos y el error de validación cruzada $\text{CV}(\lambda)$. La **curva de validación** es la gráfica de $\lambda \mapsto \big(\text{err}_{\text{ent}}(\lambda), \text{CV}(\lambda)\big)$, y el valor elegido es
$$
\lambda^{*} = \arg\min_{\lambda} \text{CV}(\lambda).
$$
:::

:::nota[Qué representa cada elemento]
- $\lambda$ = el hiperparámetro, aquí el número de vecinos $k$.
- $\text{err}_{\text{ent}}(\lambda)$ = el error del modelo en las ventas que usó.
- $\text{CV}(\lambda)$ = su error estimado en ventas nuevas.
:::

:::nota[Qué hace cada parámetro]
- **$k$ marcado:** solo mueve la línea vertical.
- **$n$, tamaño de la muestra:** si aumenta, el mejor $k$ suele crecer, porque hay más vecinos parecidos disponibles.
- **$\sigma$, ruido:** si aumenta, conviene promediar más y el mejor $k$ crece.
:::

:::nota[Qué significa cada símbolo]
- $\lambda$: hiperparámetro; $\lambda^{*}$: valor con menor error de validación; $k$: número de vecinos.
- $\text{err}_{\text{ent}}$: error de entrenamiento; $\text{CV}$: error de validación cruzada con 5 pliegues.
:::

## Cómo usar la visualización

El eje horizontal es el número de vecinos; hacia la derecha el modelo es más simple. La curva azul es el error de entrenamiento y la naranja el de validación cruzada con 5 pliegues. La línea vertical marca un valor de $k$ cuyos errores da el panel, junto con el mejor $k$. La reproducción la recorre de 1 a 40.

Carga un solo vecino y compara los dos errores. Carga demasiados vecinos. Sube el ruido y observa hacia dónde se mueve el mejor $k$.

## Ejemplo

Para 80 ventas de viviendas, con precios en millones de pesos, los errores cuadráticos medios son:

1. Con $k = 1$: entrenamiento $0$, porque cada venta es su propia vecina más cercana; validación $0.19$.
2. Con $k = 8$: entrenamiento $0.08$, validación $0.11$.
3. Con $k = 40$: entrenamiento $0.18$, validación $0.22$.
4. La U de validación tiene su mínimo cerca de $k = 8$; ese es el valor que se elige.
5. El error de entrenamiento no sirve para elegir: sería mínimo con $k = 1$, justo donde el modelo sobreajusta más.

:::figura[Un solo vecino: con k = 1 el error de entrenamiento es cero y el de validación cruzada queda muy por encima.]{componente="CrossValidationViz"}
```yaml
modo: validacion
valores:
  vecinos: 1
  n: 80
  ruido: 0.3
```
:::

## Propiedades

- **Forma de U:** la validación es alta en ambos extremos de complejidad.
- **Entrenamiento monótono en la complejidad:** en familias anidadas, el error de entrenamiento baja al aumentar la flexibilidad.
- **Elección del hiperparámetro:** el mínimo de la curva de validación da el valor elegido, aunque es un estimador optimista de su error.
- **Regla de un error estándar:** se suele preferir el modelo más simple cuyo error está a menos de un error estándar del mínimo, es decir, la desviación de los errores entre pliegues dividida entre la raíz cuadrada del número de pliegues.
- **Depende de los datos:** con más datos el mejor $k$ crece, aunque más despacio que $n$; con más ruido conviene promediar más vecinos, un modelo más simple.

:::figura[Demasiados vecinos: con k = 40, el promedio de media muestra aplana las predicciones y ambos errores son altos.]{componente="CrossValidationViz"}
```yaml
modo: validacion
valores:
  vecinos: 40
  n: 80
  ruido: 0.3
```
:::

## Errores comunes

- **Elegir con el error de entrenamiento.** Siempre favorece el modelo más flexible.
- **Reportar el mínimo de la curva como error esperado.** Es optimista; hace falta una prueba aparte o validación anidada.
- **Leer el eje al revés.** En vecinos más cercanos, más $k$ es menos flexible; en polinomios, más grado es más flexible.
- **Variar varios hiperparámetros a la vez sin separarlos.** La curva muestra uno; para varios se usa una búsqueda en rejilla.

:::figura[Mucho ruido: con desviación 0.8 el mínimo de la validación se desplaza hacia más vecinos, porque conviene promediar más.]{componente="CrossValidationViz"}
```yaml
modo: validacion
valores:
  vecinos: 15
  n: 80
  ruido: 0.8
```
:::

## Conexiones

Muestra cómo la [[capacidad-de-un-modelo]] produce [[sobreajuste-y-subajuste]], estimando el error con [[validacion-cruzada-k-fold]]. Se contrasta con las [[curvas-de-aprendizaje]], que varían los datos. Elegir el mínimo es el caso de un hiperparámetro de la [[busqueda-en-rejilla-de-hiperparametros|búsqueda en rejilla]], y reportarlo sin corrección requiere la [[validacion-cruzada-anidada|validación anidada]].

## Formulario

:::formula[Curva de validación]
$$
\lambda \mapsto \big(\text{err}_{\text{ent}}(\lambda),\ \text{CV}(\lambda)\big)
$$

- $\lambda$: hiperparámetro; $\text{err}_{\text{ent}}$: error con los datos de ajuste; $\text{CV}$: error de validación cruzada.
:::

:::formula[Valor elegido]
$$
\lambda^{*} = \arg\min_{\lambda} \text{CV}(\lambda)
$$

- El valor del hiperparámetro con menor error estimado.
:::

:::formula[Vecinos más cercanos]
$$
\hat f(x) = \frac{1}{k}\sum_{i \in N_k(x)} y_i
$$

- $N_k(x)$: los $k$ datos más cercanos a $x$; $k$: el hiperparámetro de la curva.
:::
