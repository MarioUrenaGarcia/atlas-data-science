---
id: optimizacion-bayesiana-de-hiperparametros
titulo: Optimización bayesiana de hiperparámetros
titulo_en: Bayesian optimization
alias:
  - optimización bayesiana
  - Bayesian optimization
  - mejora esperada
modulo: 13
submodulo: '13.2'
orden: 36
nivel: intermedio
prerrequisitos:
  - busqueda-aleatoria-de-hiperparametros
relaciones:
  - tipo: contrasta
    id: busqueda-aleatoria-de-hiperparametros
  - tipo: relacionado
    id: hyperband-y-halving-sucesivo
etiquetas:
  - hiperparámetros
  - modelo sustituto
  - proceso gaussiano
  - mejora esperada
  - exploración y explotación
resumen: >
  Elige cada nueva configuración de hiperparámetros con un modelo probabilístico del error ajustado a las
  evaluaciones anteriores, probando donde la mejora esperada es mayor. Encuentra buenos valores con pocas evaluaciones.
formula: 'x_{t+1} = \arg\max_{x} \text{EI}(x), \qquad \text{EI}(x) = (y^{*} - \mu(x))\,\Phi(z) + \sigma(x)\,\varphi(z), \quad z = \frac{y^{*} - \mu(x)}{\sigma(x)}'
visualizacion:
  componente: HyperparameterSearch
  parametros:
    modo: bayesiana
    valores:
      escala: 0.1
      verdad: 1
    casos:
      - nombre: 'Escala adecuada'
        descripcion: 'Con ℓ = 0.1 el modelo primero explora el mínimo ancho cerca de 0.26 y después salta al valle angosto cerca de 0.72, que encuentra en unas 10 evaluaciones.'
        valores: {escala: 0.1}
      - nombre: 'Modelo demasiado suave'
        descripcion: 'Con ℓ = 0.3 el modelo cree que la función cambia despacio, se confía en el mínimo ancho y no descubre el valle angosto en 15 evaluaciones.'
        valores: {escala: 0.3}
      - nombre: 'Modelo demasiado nervioso'
        descripcion: 'Con ℓ = 0.03 cada evaluación informa solo de su vecindad: el modelo recorre el intervalo poco a poco y tarda casi todo el presupuesto en llegar al valle.'
        valores: {escala: 0.03}
referencias:
  - clave: murphy
  - clave: bishop
publicado: true
---

## Intuición

Entrenar una red con una tasa de aprendizaje dada puede tardar horas, así que cada evaluación del error de validación es cara. La búsqueda en rejilla y la aleatoria eligen dónde probar sin mirar los resultados; la optimización bayesiana sí los mira. Después de cada evaluación, ajusta un modelo barato del error como función del hiperparámetro, el modelo sustituto, que da para cada valor una predicción y una incertidumbre. Cerca de los puntos ya probados la incertidumbre es pequeña; lejos de ellos, grande.

Con ese modelo decide dónde evaluar después. Hay dos tentaciones. Una es probar cerca del mejor valor encontrado, donde el modelo predice un error bajo: explotar. La otra es probar donde el modelo no sabe casi nada, porque ahí podría haber algo mejor: explorar. La mejora esperada combina ambas: mide cuánto se espera bajar del mejor error actual, contando la predicción y la incertidumbre. Se evalúa el punto donde es máxima, se actualiza el modelo y se repite.

El resultado suele ser que pocas evaluaciones bastan, porque cada una se coloca donde más información aporta. El costo es el cálculo del modelo, despreciable comparado con entrenar una red.

## Definición

:::definicion[Optimización bayesiana]
Sea $f(x)$ el error de validación con hiperparámetro $x$, caro de evaluar. Con las evaluaciones $(x_1, y_1), \dots, (x_t, y_t)$, un proceso gaussiano da para cada $x$ una distribución normal del valor de $f(x)$, con media $\mu(x)$ y desviación $\sigma(x)$. Con el mejor valor observado $y^{*} = \min_i y_i$, la **mejora esperada** es
$$
\text{EI}(x) = \mathbb{E}\big[\max(0,\ y^{*} - f(x))\big] = (y^{*} - \mu(x))\,\Phi(z) + \sigma(x)\,\varphi(z), \qquad z = \frac{y^{*} - \mu(x)}{\sigma(x)},
$$
y el siguiente punto es $x_{t+1} = \arg\max_x \text{EI}(x)$. Se evalúa $y_{t+1} = f(x_{t+1})$ y se repite hasta agotar el presupuesto.
:::

El proceso gaussiano con núcleo $k(x, x') = \exp\big(-(x - x')^2 / (2\ell^2)\big)$ supone que valores cercanos del hiperparámetro dan errores parecidos; la escala de longitud $\ell$ fija qué tan cerca.

:::nota[Qué representa cada elemento]
- $\mu(x)$ = lo que el modelo cree que vale el error en $x$.
- $\sigma(x)$ = cuánto duda el modelo en $x$; es casi cero en los puntos evaluados.
- $\text{EI}(x)$ = cuánto se espera mejorar el mejor error actual si se evalúa $x$.
:::

:::nota[Qué hace cada parámetro]
- **$\ell$, escala de longitud:** la distancia a la que dos evaluaciones se parecen. Si aumenta, el modelo supone una función más suave, confía más en lo ya visto y explora menos; si es muy pequeña, cada evaluación informa solo de su vecindad.
- **Mostrar la función verdadera:** dibuja el error real, que el método no conoce, para comparar.
:::

:::nota[Qué significa cada símbolo]
- $f$: error de validación; $x$: hiperparámetro; $x_t$, $y_t$: evaluación $t$ y su error; $t$: número de evaluaciones hechas.
- $\mu(x)$, $\sigma(x)$: media y desviación del modelo sustituto; $y^{*}$: mejor error observado; $z$: mejora estandarizada.
- $\Phi$, $\varphi$: función de distribución y densidad de la normal estándar; $\mathbb{E}$: esperanza; $k$: núcleo; $\ell$: escala de longitud; $\exp$: exponencial.
:::

## Cómo usar la visualización

La línea punteada es el error verdadero, con un mínimo ancho y poco profundo cerca de 0.26 y un valle angosto y profundo cerca de 0.72. Los puntos naranjas son las evaluaciones, que empiezan en 0.1 y 0.9. La curva azul es la media del modelo sustituto y la banda, dos desviaciones. Abajo, la curva de la mejora esperada; la línea vertical marca su máximo, el siguiente punto. Cada paso de la reproducción hace una evaluación, hasta 15.

Avanza paso a paso y observa cómo la banda se cierra en cada punto evaluado. Compara el caso de un modelo demasiado suave con el de escala adecuada. Desactiva la función verdadera y trata de adivinar el siguiente punto antes de avanzar.

## Ejemplo

El mejor error encontrado es $y^{*} = 0.40$ y el modelo considera tres candidatos.

1. Candidato A, lejos de lo evaluado: $\mu = 0.45$, $\sigma = 0.10$. Entonces $z = (0.40 - 0.45)/0.10 = -0.5$, con $\Phi(-0.5) = 0.3085$ y $\varphi(-0.5) = 0.3521$.
2. $\text{EI}_A = (-0.05)(0.3085) + 0.10(0.3521) = -0.0154 + 0.0352 = 0.0198$. Aunque se predice peor que el mejor actual, la incertidumbre le da mejora esperada.
3. Candidato B, junto al mejor punto: $\mu = 0.38$, $\sigma = 0.01$, $z = 2$, $\Phi(2) = 0.9772$, $\varphi(2) = 0.0540$: $\text{EI}_B = 0.02(0.9772) + 0.01(0.0540) \approx 0.0201$.
4. Candidato C, ya bien conocido y malo: $\mu = 0.50$, $\sigma = 0.02$, $z = -5$: $\text{EI}_C \approx 10^{-9}$, nada que ganar.
5. A y B empatan casi exactamente: la mejora esperada pesa por igual explorar donde hay duda y explotar donde la predicción es buena. Se elige B por muy poco.

:::figura[Diez evaluaciones con ℓ = 0.1: tras explorar el mínimo ancho cerca de 0.26, el método salta al valle angosto y encuentra un error de 0.322 en 0.715, cerca del mínimo verdadero de 0.321 en 0.72.]{componente="HyperparameterSearch"}
```yaml
modo: bayesiana
valores:
  escala: 0.1
  verdad: 1
  pasos: 8
```
:::

## Propiedades

- **Eficiente en evaluaciones:** está pensada para funciones caras, donde unas decenas de evaluaciones son todo el presupuesto.
- **Equilibra exploración y explotación:** la mejora esperada crece con predicciones bajas y con incertidumbre alta.
- **Secuencial:** cada punto depende de los anteriores, así que se paraleliza peor que la búsqueda aleatoria.
- **Depende del modelo sustituto:** si sus supuestos, como la escala $\ell$, no se ajustan a la función, puede quedarse atrapada en un mínimo local.
- **Pocas dimensiones:** funciona bien con hasta unas decenas de hiperparámetros; con muchos más, el modelo sustituto pierde precisión.

:::figura[Modelo demasiado suave: con ℓ = 0.3 y las 15 evaluaciones, el método se queda en el mínimo ancho, con error 0.460 cerca de 0.26, y nunca prueba el valle angosto cerca de 0.72.]{componente="HyperparameterSearch"}
```yaml
modo: bayesiana
valores:
  escala: 0.3
  verdad: 1
  pasos: 13
```
:::

## Errores comunes

- **Pensar que garantiza el mínimo global.** Es una heurística guiada por un modelo; con un modelo inadecuado puede ignorar regiones enteras.
- **Usarla con evaluaciones baratas.** Si cada evaluación tarda milisegundos, la búsqueda aleatoria con muchos puntos es más simple y rápida.
- **Fijar la escala sin ajustarla.** En la práctica los parámetros del proceso gaussiano se estiman con las evaluaciones, por máxima verosimilitud.
- **Confundir la banda con el ruido de los datos.** La banda es la incertidumbre del modelo sobre la función, que baja al evaluar; no es la variabilidad de los datos de entrenamiento.

:::figura[Modelo demasiado nervioso: con ℓ = 0.03 cada evaluación solo informa de su vecindad; tras 15 evaluaciones el método apenas llega al valle, con error 0.334 en 0.705.]{componente="HyperparameterSearch"}
```yaml
modo: bayesiana
valores:
  escala: 0.03
  verdad: 1
  pasos: 13
```
:::

## Conexiones

Mejora la [[busqueda-aleatoria-de-hiperparametros]] usando los resultados anteriores. Su modelo sustituto es una [[distribucion-normal]] para cada punto, actualizada con los datos según el [[teorema-de-bayes]]. Se combina con [[hyperband-y-halving-sucesivo|Hyperband]] en métodos que, además, cortan entrenamientos poco prometedores.

## Formulario

:::formula[Mejora esperada]
$$
\text{EI}(x) = (y^{*} - \mu(x))\,\Phi(z) + \sigma(x)\,\varphi(z), \qquad z = \frac{y^{*} - \mu(x)}{\sigma(x)}
$$

- $y^{*}$: mejor error observado; $\mu(x)$, $\sigma(x)$: media y desviación del modelo sustituto en $x$; $\Phi$, $\varphi$: distribución y densidad normal estándar; $z$: mejora estandarizada.
:::

:::formula[Siguiente evaluación]
$$
x_{t+1} = \arg\max_{x} \text{EI}(x)
$$

- $x_{t+1}$: hiperparámetro que se evalúa después de las $t$ evaluaciones hechas.
:::

:::formula[Núcleo gaussiano]
$$
k(x, x') = \exp\!\Big(-\frac{(x - x')^2}{2\ell^2}\Big)
$$

- $x$, $x'$: dos valores del hiperparámetro; $\ell$: escala de longitud; $\exp$: exponencial; mide cuánto se parecen sus errores.
:::
