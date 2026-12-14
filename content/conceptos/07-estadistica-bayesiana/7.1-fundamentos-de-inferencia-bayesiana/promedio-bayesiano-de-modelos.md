---
id: promedio-bayesiano-de-modelos
titulo: Promedio bayesiano de modelos
titulo_en: Bayesian model averaging
alias:
  - BMA
  - promediado de modelos
modulo: 7
submodulo: '7.1'
orden: 29
nivel: avanzado
prerrequisitos:
  - comparacion-bayesiana-de-modelos
  - distribucion-predictiva-posterior
relaciones:
  - tipo: relacionado
    id: comparacion-bayesiana-de-modelos
etiquetas:
  - comparación de modelos
  - predicción
  - incertidumbre de modelo
  - mezclas
resumen: >
  Predicción que mezcla las predicciones de varios modelos con pesos iguales a sus probabilidades
  posteriores, en lugar de elegir uno solo. Incorpora la incertidumbre sobre cuál modelo es adecuado.
formula: 'p(\tilde{y} \mid y) = \sum_{j} p(\tilde{y} \mid y, M_j)\,P(M_j \mid y)'
visualizacion:
  componente: ModelLab
  parametros:
    modo: promedio
    modelos:
      - nombre: indiferencia
        valor: 0.5
      - nombre: abierto
        a: 1
        b: 1
      - nombre: preferencia
        a: 8
        b: 2
    datos: [1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1]
    futuros: 10
    contexto: Después de la prueba con 40 clientes, la empresa quiere predecir cuántos de los próximos 10 clientes preferirán el empaque nuevo.
referencias:
  - clave: gelman-bda
  - clave: hastie-esl
    capitulo: '8.8'
  - clave: murphy
publicado: true
---

## Intuición

Tras la prueba del empaque con 40 clientes, ningún modelo ganó con claridad: "preferencia" tiene probabilidad 0.51, "abierto" 0.34 e "indiferencia" 0.15. La empresa necesita predecir cuántos de los próximos 10 clientes preferirán el empaque nuevo para decidir cuánto producir.

Elegir "preferencia" y predecir solo con él sería ignorar que hay un 49 % de probabilidad de que otro modelo sea el adecuado. El promedio bayesiano de modelos hace lo natural: pide a cada modelo su predicción y las mezcla con pesos iguales a la credibilidad de cada uno. La predicción resultante es más ancha que la de cualquier modelo aislado, porque suma la incertidumbre sobre el modelo a la incertidumbre dentro de cada modelo.

Es la regla de probabilidad total aplicada a los modelos: si no se sabe cuál es el correcto, se promedia sobre todos.

## Definición

:::definicion[Promedio bayesiano de modelos]
Para una cantidad de interés $\Delta$ (un dato futuro, un efecto) y modelos $M_1, \dots, M_J$,
$$
p(\Delta \mid y) = \sum_{j=1}^{J} p(\Delta \mid y, M_j)\,P(M_j \mid y),
$$
con $P(M_j \mid y)$ la probabilidad posterior de cada modelo.
:::

donde $y$ son los datos; $p(\Delta \mid y, M_j)$ es la posterior (o predictiva) de $\Delta$ bajo el modelo $j$; $J$ es el número de modelos.

La media y la varianza de la mezcla son
$$
\mathbb{E}[\Delta \mid y] = \sum_j w_j \mu_j, \qquad \operatorname{Var}(\Delta \mid y) = \sum_j w_j \sigma_j^2 + \sum_j w_j (\mu_j - \bar{\mu})^2,
$$
donde $w_j = P(M_j \mid y)$; $\mu_j$ y $\sigma_j^2$ son la media y la varianza bajo el modelo $j$; $\bar{\mu} = \sum_j w_j \mu_j$.

## Cómo usar la visualización

A la izquierda se ven las probabilidades posteriores de los modelos conforme llegan los clientes. A la derecha, los puntos huecos son la predicción de cada modelo para los próximos 10 clientes y las barras grises, la predicción promediada con los pesos actuales.

Experimentos sugeridos:

1. Con 0 clientes, observa que la mezcla usa pesos iguales y es muy ancha.
2. Avanza y observa que las barras se parecen cada vez más a la predicción de "preferencia", sin coincidir.
3. Al final compara las medias: 6.58 para la mezcla frente a 7.00 de "preferencia".

## Ejemplo

Pesos tras 27 de 40: $w = (0.152,\ 0.339,\ 0.509)$. Predicción para 10 clientes nuevos:

1. Indiferencia: $\operatorname{Binomial}(10, 0.5)$, media $5.00$.
2. Abierto: beta-binomial con posterior $\operatorname{Beta}(28, 14)$, media $6.67$.
3. Preferencia: beta-binomial con posterior $\operatorname{Beta}(35, 15)$, media $7.00$.
4. Mezcla: media $0.152 \cdot 5.00 + 0.339 \cdot 6.67 + 0.509 \cdot 7.00 = 6.58$.
5. $P(\tilde{y} \ge 8 \mid y) = 0.321$ según la mezcla.

:::figura[Predicción para 10 clientes nuevos promediada sobre tres modelos]{componente="ModelLab"}
```yaml
modo: promedio
modelos:
  - nombre: indiferencia
    valor: 0.5
  - nombre: abierto
    a: 1
    b: 1
  - nombre: preferencia
    a: 8
    b: 2
datos: [1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1]
futuros: 10
```
:::

## Propiedades

- **Mejor predicción en promedio.** Bajo el propio modelo bayesiano, la mezcla minimiza la pérdida logarítmica esperada frente a cualquier modelo individual.
- **Varianza adicional.** El término $\sum_j w_j(\mu_j - \bar{\mu})^2$ mide el desacuerdo entre modelos.
- **Regresión.** Con muchos predictores posibles, cada subconjunto es un modelo; el BMA da probabilidades de inclusión de cada variable.
- **Costo.** El número de modelos puede ser enorme; se usan muestreos sobre el espacio de modelos o se restringe a modelos con probabilidad no despreciable (ventana de Occam).
- **Supone que algún modelo es adecuado.** Si ninguno lo es, los pesos tienden a concentrarse en el menos malo; el apilamiento (stacking) es una alternativa que optimiza directamente la predicción.

:::figura[Con un solo cliente los pesos casi no cambian y la predicción promediada es muy ancha]{componente="ModelLab"}
```yaml
modo: promedio
modelos:
  - nombre: indiferencia
    valor: 0.5
  - nombre: abierto
    a: 1
    b: 1
  - nombre: preferencia
    a: 8
    b: 2
datos: [1]
futuros: 10
```
:::

## Errores comunes

- **Promediar parámetros que no significan lo mismo.** Un coeficiente en un modelo con otra variable no es el mismo parámetro; se promedian predicciones o cantidades comparables.
- **Usar pesos de un criterio sin justificarlo.** Pesos de AIC o BIC no son probabilidades posteriores salvo aproximaciones bajo supuestos concretos.
- **Creer que la mezcla está siempre cerca del mejor modelo.** Si dos modelos con peso similar predicen cosas opuestas, la mezcla puede ser bimodal.

## Conexiones

Usa los pesos de la [[comparacion-bayesiana-de-modelos]] y las predicciones de la [[distribucion-predictiva-posterior]] de cada modelo. Es la versión bayesiana de los métodos de ensamble del aprendizaje automático.

## Formulario

:::formula[Promedio bayesiano de modelos]
$$
p(\Delta \mid y) = \sum_{j=1}^J p(\Delta \mid y, M_j)\,P(M_j \mid y)
$$
- $\Delta$: cantidad a predecir o estimar.
- $P(M_j \mid y)$: probabilidad posterior del modelo $j$.
:::

:::formula[Media de la mezcla]
$$
\bar{\mu} = \sum_j w_j \mu_j
$$
- $w_j = P(M_j \mid y)$; $\mu_j$: media bajo el modelo $j$.
:::

:::formula[Varianza de la mezcla]
$$
\operatorname{Var}(\Delta \mid y) = \sum_j w_j \sigma_j^2 + \sum_j w_j (\mu_j - \bar{\mu})^2
$$
- $\sigma_j^2$: varianza bajo el modelo $j$.
- El segundo término mide el desacuerdo entre modelos.
:::
